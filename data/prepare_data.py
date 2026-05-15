import pandas as pd
import ast
from pathlib import Path

BASE_DIR = Path(__file__).parent

movies_path = BASE_DIR / "tmdb_5000_movies.csv"
credits_path = BASE_DIR / "tmdb_5000_credits.csv"

print("Looking for movies file at:", movies_path)
print("Looking for credits file at:", credits_path)

if not movies_path.exists():
    raise FileNotFoundError(f"Missing file: {movies_path}")

if not credits_path.exists():
    raise FileNotFoundError(f"Missing file: {credits_path}")

movies = pd.read_csv(movies_path, engine="python", on_bad_lines="skip")
credits = pd.read_csv(credits_path, engine="python", on_bad_lines="skip")

print("Movies rows loaded:", len(movies))
print("Credits rows loaded:", len(credits))

def parse_json_list(value):
    try:
        if pd.isna(value) or value == "":
            return []
        return ast.literal_eval(value)
    except Exception:
        return []

movies_out = movies[[
    "id", "title", "budget", "revenue", "release_date",
    "vote_average", "vote_count", "popularity"
]].copy()

movies_out.rename(columns={"id": "movie_id"}, inplace=True)
movies_out.to_csv(BASE_DIR / "clean_movies.csv", index=False)

genre_rows = []
for _, row in movies.iterrows():
    for genre in parse_json_list(row.get("genres")):
        genre_rows.append({
            "movie_id": row["id"],
            "genre": genre.get("name")
        })

pd.DataFrame(genre_rows).dropna().drop_duplicates().to_csv(
    BASE_DIR / "movie_genres.csv", index=False
)

keyword_rows = []
for _, row in movies.iterrows():
    for keyword in parse_json_list(row.get("keywords")):
        keyword_rows.append({
            "movie_id": row["id"],
            "keyword": keyword.get("name")
        })

pd.DataFrame(keyword_rows).dropna().drop_duplicates().to_csv(
    BASE_DIR / "movie_keywords.csv", index=False
)

company_rows = []
for _, row in movies.iterrows():
    for company in parse_json_list(row.get("production_companies")):
        company_rows.append({
            "movie_id": row["id"],
            "company": company.get("name")
        })

pd.DataFrame(company_rows).dropna().drop_duplicates().to_csv(
    BASE_DIR / "movie_companies.csv", index=False
)

actor_rows = []
for _, row in credits.iterrows():
    for cast in parse_json_list(row.get("cast"))[:5]:
        actor_rows.append({
            "movie_id": row["movie_id"],
            "actor": cast.get("name"),
            "character": cast.get("character")
        })

pd.DataFrame(actor_rows).dropna(subset=["movie_id", "actor"]).drop_duplicates().to_csv(
    BASE_DIR / "movie_actors.csv", index=False
)

director_rows = []
for _, row in credits.iterrows():
    for crew in parse_json_list(row.get("crew")):
        if crew.get("job") == "Director":
            director_rows.append({
                "movie_id": row["movie_id"],
                "director": crew.get("name")
            })

pd.DataFrame(director_rows).dropna().drop_duplicates().to_csv(
    BASE_DIR / "movie_directors.csv", index=False
)

print("Done. Created files:")
for file in [
    "clean_movies.csv",
    "movie_genres.csv",
    "movie_keywords.csv",
    "movie_companies.csv",
    "movie_actors.csv",
    "movie_directors.csv",
]:
    print(BASE_DIR / file)