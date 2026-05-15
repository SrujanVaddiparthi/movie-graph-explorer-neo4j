## 1. Data Choice

We used the TMDB movie dataset to build a highly connected graph of movies, actors, directors, genres, keywords, and production companies.

This dataset was chosen because it contains rich multi-entity relationships that are well suited for graph modeling, Cypher querying, and D3-based visualization.

## 2. Process

The database was built using a combination of Python preprocessing and Neo4j data loading.

### Steps
- Downloaded the raw TMDB movies and credits datasets
- Encountered parsing issues because several columns contained nested JSON-like structures
- Built a preprocessing script (`data/prepare_data.py`) to clean and normalize the raw files into graph-ready CSVs
- Generated the following structured CSV files:
  - `clean_movies.csv`
  - `movie_genres.csv`
  - `movie_keywords.csv`
  - `movie_companies.csv`
  - `movie_actors.csv`
  - `movie_directors.csv`
- Copied the generated CSV files into Neo4j’s import folder
- Loaded the graph into Neo4j using `data/load_movies.cypher`
- Added uniqueness constraints for better consistency and loading performance
- Created relationships across multiple entity types including movies, people, genres, keywords, and companies


## 3. Volume

- MATCH (x) RETURN count(x) AS NumNodes; [NumNodes: 31358]
- MATCH ()-[r]->() RETURN count(r) AS NumRelationships; [NumRelationships: 90786]


## 4. Variety (Queries)


### Query 1: Actors → Movies → Genres
MATCH p=(a:Person)-[:ACTED_IN]->(m:Movie)-[:IN_GENRE]->(g:Genre)
RETURN p
LIMIT 50;
![alt text](<Screenshot 2026-04-28 231259.png>)

### Query 2: Directors with their actors
MATCH p=(d:Person)-[:DIRECTED]->(m:Movie)<-[:ACTED_IN]-(a:Person)
RETURN p
LIMIT 50;
![alt text](<Screenshot 2026-04-28 231318.png>)

### Query 3: Movies with keyword "love"
MATCH p=(m:Movie)-[:HAS_KEYWORD]->(k:Keyword)
WHERE k.name CONTAINS 'love'
RETURN p
LIMIT 50;
![alt text](<Screenshot 2026-04-28 231356.png>)

### Query 4: Companies → Movies → Genres
MATCH p=(c:Company)-[:PRODUCED]->(m:Movie)-[:IN_GENRE]->(g:Genre)
RETURN p
LIMIT 50;
![alt text](<Screenshot 2026-04-28 231406.png>)

### Query 5: Tom Hanks co-actor network
MATCH p=(a:Person)-[:ACTED_IN]->(m:Movie)<-[:ACTED_IN]-(b:Person)
WHERE a.name = 'Tom Hanks'
RETURN p
LIMIT 50;
![alt text](<Screenshot 2026-04-28 231414.png>)


## 5. Bells and Whistles

Since the starter Neo4j + D3 application was provided for the project, our work focused on going beyond the default setup by customizing it for our movie graph dataset.

### Database and Data Preparation Enhancements
- Built a multi-entity movie graph from the TMDB dataset instead of loading flat records only
- Modeled multiple node types: `Movie`, `Person`, `Genre`, `Keyword`, and `Company`
- Modeled multiple relationship types including `ACTED_IN`, `DIRECTED`, `IN_GENRE`, `HAS_KEYWORD`, and `PRODUCED`
- Created a Python preprocessing pipeline to normalize nested TMDB fields into graph-ready CSV files
- Added Neo4j uniqueness constraints to improve consistency and loading reliability
- Loaded a large graph with 31,358 nodes and 90,786 relationships

### Starter App Customizations
- Updated the starter application so its queries worked with our movie graph schema
- Added preset query options for easier exploration of the dataset
- Updated styling and color mapping to distinguish Movies, People, Genres, Keywords, and Companies
- Added a legend to make node types easier to interpret
- Configured tooltips and graph display to show relevant movie graph details
- Adapted the visualization to support exploration of multiple relationship patterns in the dataset