const queryButton = document.querySelector(`#query-btn`);
const queryInput = document.querySelector(`#cypher-query`);
const presetQuery = document.querySelector(`#preset-query`);
const stats = document.querySelector(`#stats`);
const tooltip = document.querySelector(`#tooltip`);

queryButton.addEventListener(`click`, runQuery);

presetQuery.addEventListener(`change`, event => {
  if (event.target.value) {
    queryInput.value = event.target.value;
    runQuery();
  }
});

queryInput.addEventListener(`keyup`, event => {
  if (event.key === `Enter` && event.ctrlKey) {
    runQuery();
  }
});

function runQuery() {
  const query = queryInput.value.trim();

  if (!query) {
    stats.textContent = `Please enter a Cypher query.`;
    return;
  }

  stats.textContent = `Loading graph...`;

  fetch(`/graph?cypher=${encodeURIComponent(query)}`)
    .then(res => res.json())
    .then(data => {
      if (data.error) {
        stats.textContent = data.error;
        return;
      }

      drawGraph(data);
      stats.textContent = `${data.nodes.length} nodes • ${data.links.length} relationships`;
    })
    .catch(error => {
      stats.textContent = `Error: ${error.message}`;
    });
}

function drawGraph(data) {
  const svg = d3.select(`svg`);
  const width = document.querySelector(`#graph-area`).clientWidth;
  const height = window.innerHeight;

  svg.selectAll(`*`).remove();

  const zoomLayer = svg.append(`g`);

  svg.call(
    d3.zoom()
      .scaleExtent([0.2, 4])
      .on(`zoom`, event => {
        zoomLayer.attr(`transform`, event.transform);
      })
  );

  const simulation = d3.forceSimulation(data.nodes)
    .force(`link`, d3.forceLink(data.links).id(d => d.id).distance(130))
    .force(`charge`, d3.forceManyBody().strength(-420))
    .force(`center`, d3.forceCenter(width / 2, height / 2))
    .force(`collide`, d3.forceCollide(45));

  const link = zoomLayer.append(`g`)
    .selectAll(`line`)
    .data(data.links)
    .join(`line`)
    .attr(`stroke-width`, 2);

  const linkLabel = zoomLayer.append(`g`)
    .selectAll(`text`)
    .data(data.links)
    .join(`text`)
    .text(d => d.type)
    .attr(`font-size`, 10)
    .attr(`fill`, `#6b7280`);

  const node = zoomLayer.append(`g`)
    .selectAll(`circle`)
    .data(data.nodes)
    .join(`circle`)
    .attr(`r`, d => getRadius(d))
    .attr(`class`, d => d.label)
    .on(`mouseover`, showTooltip)
    .on(`mousemove`, moveTooltip)
    .on(`mouseout`, hideTooltip)
    .call(drag(simulation));

  const label = zoomLayer.append(`g`)
    .selectAll(`text`)
    .data(data.nodes)
    .join(`text`)
    .text(d => getNodeName(d))
    .attr(`dx`, 18)
    .attr(`dy`, `.35em`);

  simulation.on(`tick`, () => {
    link
      .attr(`x1`, d => d.source.x)
      .attr(`y1`, d => d.source.y)
      .attr(`x2`, d => d.target.x)
      .attr(`y2`, d => d.target.y);

    linkLabel
      .attr(`x`, d => (d.source.x + d.target.x) / 2)
      .attr(`y`, d => (d.source.y + d.target.y) / 2);

    node
      .attr(`cx`, d => d.x)
      .attr(`cy`, d => d.y);

    label
      .attr(`x`, d => d.x)
      .attr(`y`, d => d.y);
  });
}

function getNodeName(d) {
  return d.properties.title || d.properties.name || d.properties.movie_id || d.label;
}

function getRadius(d) {
  if (d.label.includes(`Movie`)) return 18;
  if (d.label.includes(`Person`)) return 15;
  return 13;
}

function showTooltip(event, d) {
  const props = d.properties || {};
  tooltip.style.display = `block`;
  tooltip.innerHTML = `
    <strong>${getNodeName(d)}</strong><br>
    Type: ${d.label}<br>
    ${props.release_date ? `Release: ${props.release_date}<br>` : ``}
    ${props.vote_average ? `Rating: ${props.vote_average}<br>` : ``}
    ${props.popularity ? `Popularity: ${props.popularity}<br>` : ``}
  `;
  moveTooltip(event);
}

function moveTooltip(event) {
  tooltip.style.left = `${event.clientX + 14}px`;
  tooltip.style.top = `${event.clientY + 14}px`;
}

function hideTooltip() {
  tooltip.style.display = `none`;
}

function drag(simulation) {
  return d3.drag()
    .on(`start`, event => {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      event.subject.fx = event.subject.x;
      event.subject.fy = event.subject.y;
    })
    .on(`drag`, event => {
      event.subject.fx = event.x;
      event.subject.fy = event.y;
    })
    .on(`end`, event => {
      if (!event.active) simulation.alphaTarget(0);
      event.subject.fx = null;
      event.subject.fy = null;
    });
}

runQuery();