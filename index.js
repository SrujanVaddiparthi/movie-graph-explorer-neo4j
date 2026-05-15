/*   
  Neo4j D3 Graph application
  Created by Dean Ganskop
  Includes contributions from Vaishak Nair
*/
/* eslint-disable no-undef */
const express = require(`express`);
const neo4j = require(`neo4j-driver`);

const app = express();
const port = 3000;

const driver = neo4j.driver(
  `bolt://localhost:7687`,
  neo4j.auth.basic(`neo4j`, `password`)
);

const databaseName = `neo4j`;

app.use(express.static(`public`));

app.get(`/graph`, async (req, res) => {
  const session = driver.session({ database: databaseName });

  try {
    const query = req.query.cypher;
    const nodesMap = new Map();
    const links = [];

    if (!query) {
      return res.status(400).json({
        error: `Missing Cypher query`,
        nodes: [],
        links: []
      });
    }

    const result = await session.run(query);

    result.records.forEach(record => {
      record.keys.forEach(key => {
        const value = record.get(key);

        if (!value) {
          return;
        }

        processValue(value, nodesMap, links);
      });
    });

    if (query.includes(`MATCH`) && query.includes(`RETURN`) && links.length === 0) {
      inferRelationships(result, nodesMap, links);
    }

    const nodes = Array.from(nodesMap.values());

    console.log(`Returning ${nodes.length} nodes and ${links.length} relationships`);

    res.json({
      nodes,
      links,
      query
    });
  }
  catch (error) {
    console.error(`Error executing query:`, error);
    res.status(500).json({
      error: `Database query error: ${error.message}`,
      nodes: [],
      links: []
    });
  }
  finally {
    await session.close();
  }
});

function processValue(value, nodesMap, links) {
  if (neo4j.isNode(value)) {
    processNode(value, nodesMap);
  }
  else if (neo4j.isRelationship(value)) {
    processRelationship(value, links);
  }
  else if (neo4j.isPath(value)) {
    processPath(value, nodesMap, links);
  }
  else if (Array.isArray(value)) {
    value.forEach(item => {
      processValue(item, nodesMap, links);
    });
  }
  else if (typeof value === `object`) {
    Object.values(value).forEach(prop => {
      processValue(prop, nodesMap, links);
    });
  }
}

function processNode(node, nodesMap) {
  const identity = node.identity.toString();

  if (!nodesMap.has(identity)) {
    nodesMap.set(identity, {
      id: identity,
      label: node.labels.join(` `),
      properties: node.properties
    });
  }
}

function processRelationship(rel, links) {
  links.push({
    source: rel.start.toString(),
    target: rel.end.toString(),
    type: rel.type,
    properties: rel.properties
  });
}

function processPath(path, nodesMap, links) {
  path.segments.forEach(segment => {
    processNode(segment.start, nodesMap);
    processNode(segment.end, nodesMap);
    processRelationship(segment.relationship, links);
  });
}

function inferRelationships(result, nodesMap, links) {
  result.records.forEach(record => {
    const recordNodes = [];

    const nodeKeys = record.keys.filter(key => {
      const value = record.get(key);
      return neo4j.isNode(value);
    });

    nodeKeys.forEach(key => {
      const node = record.get(key);
      recordNodes.push({
        key,
        node
      });
    });

    if (recordNodes.length >= 2) {
      for (let i = 0; i < recordNodes.length; i++) {
        for (let j = i + 1; j < recordNodes.length; j++) {
          const sourceNode = recordNodes[i].node;
          const targetNode = recordNodes[j].node;

          links.push({
            source: sourceNode.identity.toString(),
            target: targetNode.identity.toString(),
            type: `RELATED_TO`,
            inferred: true
          });
        }
      }
    }
  });
}

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});