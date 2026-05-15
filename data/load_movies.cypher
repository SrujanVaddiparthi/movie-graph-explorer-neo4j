// Clear existing database
MATCH (n)
DETACH DELETE n;

// Constraints for uniqueness and faster loading
CREATE CONSTRAINT movie_id IF NOT EXISTS
FOR (m:Movie)
REQUIRE m.movie_id IS UNIQUE;

CREATE CONSTRAINT person_name IF NOT EXISTS
FOR (p:Person)
REQUIRE p.name IS UNIQUE;

CREATE CONSTRAINT genre_name IF NOT EXISTS
FOR (g:Genre)
REQUIRE g.name IS UNIQUE;

CREATE CONSTRAINT keyword_name IF NOT EXISTS
FOR (k:Keyword)
REQUIRE k.name IS UNIQUE;

CREATE CONSTRAINT company_name IF NOT EXISTS
FOR (c:Company)
REQUIRE c.name IS UNIQUE;

// Load Movie nodes
LOAD CSV WITH HEADERS FROM 'file:///clean_movies.csv' AS row
WITH row
WHERE row.movie_id IS NOT NULL
MERGE (m:Movie {movie_id: toInteger(row.movie_id)})
SET m.title = row.title,
    m.budget = toInteger(row.budget),
    m.revenue = toInteger(row.revenue),
    m.release_date = row.release_date,
    m.vote_average = toFloat(row.vote_average),
    m.vote_count = toInteger(row.vote_count),
    m.popularity = toFloat(row.popularity);

// Load Genre nodes and IN_GENRE relationships
LOAD CSV WITH HEADERS FROM 'file:///movie_genres.csv' AS row
WITH row
WHERE row.movie_id IS NOT NULL AND row.genre IS NOT NULL
MATCH (m:Movie {movie_id: toInteger(row.movie_id)})
MERGE (g:Genre {name: row.genre})
MERGE (m)-[:IN_GENRE]->(g);

// Load Keyword nodes and HAS_KEYWORD relationships
LOAD CSV WITH HEADERS FROM 'file:///movie_keywords.csv' AS row
WITH row
WHERE row.movie_id IS NOT NULL AND row.keyword IS NOT NULL
MATCH (m:Movie {movie_id: toInteger(row.movie_id)})
MERGE (k:Keyword {name: row.keyword})
MERGE (m)-[:HAS_KEYWORD]->(k);

// Load Company nodes and PRODUCED relationships
LOAD CSV WITH HEADERS FROM 'file:///movie_companies.csv' AS row
WITH row
WHERE row.movie_id IS NOT NULL AND row.company IS NOT NULL
MATCH (m:Movie {movie_id: toInteger(row.movie_id)})
MERGE (c:Company {name: row.company})
MERGE (c)-[:PRODUCED]->(m);

// Load Actor nodes and ACTED_IN relationships
LOAD CSV WITH HEADERS FROM 'file:///movie_actors.csv' AS row
WITH row
WHERE row.movie_id IS NOT NULL AND row.actor IS NOT NULL
MATCH (m:Movie {movie_id: toInteger(row.movie_id)})
MERGE (a:Person {name: row.actor})
SET a.type = 'Actor'
MERGE (a)-[r:ACTED_IN]->(m)
SET r.character = coalesce(row.character, 'Unknown');

// Load Director nodes and DIRECTED relationships
LOAD CSV WITH HEADERS FROM 'file:///movie_directors.csv' AS row
WITH row
WHERE row.movie_id IS NOT NULL AND row.director IS NOT NULL
MATCH (m:Movie {movie_id: toInteger(row.movie_id)})
MERGE (d:Person {name: row.director})
SET d.type = 'Director'
MERGE (d)-[:DIRECTED]->(m);

// Final volume checks
MATCH (x)
RETURN count(x) AS NumNodes;

MATCH ()-[r]->()
RETURN count(r) AS NumRelationships;