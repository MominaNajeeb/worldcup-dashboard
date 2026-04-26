// Load all 3 datasets
Promise.all([
  d3.csv("WorldCup.csv"),
  d3.csv("WorldCupMatches.csv"),
  d3.csv("WorldCupPlayers.csv")
]).then(([worldcup, matches, players]) => {

  // Convert numbers (IMPORTANT)
  worldcup.forEach(d => {
    d.Year = +d.Year;
    d.GoalsScored = +d.GoalsScored;
    d.Attendance = +String(d.Attendance).replace(/\./g, "");
  });

  matches.forEach(d => {
    d.Year = +d.Year;
    d.MatchID = +d.MatchID;
    d.HomeTeamGoals = +d.HomeTeamGoals;
    d.AwayTeamGoals = +d.AwayTeamGoals;
  });

  players.forEach(d => {
    d.MatchID = +d.MatchID;
  });

  // Print to console to check
  console.log("WorldCup:", worldcup);
  console.log("Matches:", matches);
  console.log("Players:", players);

let totalMatches = matches.length;
let totalPlayers = players.length;
let totalGoals = d3.sum(worldcup, d => d.GoalsScored);

d3.select("#summaryCards").html(`
  <div class="card">
    <h3>Total Matches</h3>
    <p>${totalMatches}</p>
  </div>

  <div class="card">
    <h3>Total Players</h3>
    <p>${totalPlayers}</p>
  </div>

  <div class="card">
    <h3>Total Goals</h3>
    <p>${totalGoals}</p>
  </div>
`);

function drawChart(metric) {
  let svg = d3.select("#mainChart");
  svg.html("");

  let width = 900;
  let height = 450;
  let margin = { top: 30, right: 30, bottom: 70, left: 70 };

  let x = d3.scaleBand()
    .domain(worldcup.map(d => d.Year))
    .range([margin.left, width - margin.right])
    .padding(0.2);

  let y = d3.scaleLinear()
    .domain([0, d3.max(worldcup, d => d[metric])])
    .range([height - margin.bottom, margin.top]);

svg.append("text")
    .attr("x", width / 2)
    .attr("y", height - 10)
    .attr("text-anchor", "middle")
    .text("Year");

svg.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", 20)
    .attr("text-anchor", "middle")
    .text(metric === "GoalsScored" ? "Goals Scored" : "Attendance");

svg.append("text")
    .attr("x", width / 2)
    .attr("y", 20)
    .attr("text-anchor", "middle")
    .style("font-size", "16px")
    .text(metric === "GoalsScored" ? "Goals per Year" : "Attendance per Year");

  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x))
    .selectAll("text")
    .attr("transform", "rotate(-45)")
    .style("text-anchor", "end");

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));

  svg.selectAll("rect")
  .data(worldcup)
  .enter()
  .append("rect")
  .attr("x", d => x(d.Year))
  .attr("y", d => y(d[metric]))
  .attr("width", x.bandwidth())
  .attr("height", d => height - margin.bottom - y(d[metric]))
  .attr("fill", d => d3.interpolateRdPu(d[metric] / d3.max(worldcup, d => d[metric])))
  .attr("stroke", d => d.Year == d3.select("#yearFilter").property("value") ? "#000000" : "none")
  .attr("stroke-width", d => d.Year == d3.select("#yearFilter").property("value") ? 3 : 0)
  .on("click", function(event, d) {
  // set dropdown to clicked year
  d3.select("#yearFilter").property("value", d.Year);

  // trigger existing logic (matches + highlight)
  d3.select("#yearFilter").dispatch("change");
});
let selectedYear = +d3.select("#yearFilter").property("value");

let selectedData = worldcup.find(d => d.Year === selectedYear);

if (selectedData) {
svg.append("text")
    .attr("x", x(selectedData.Year) + x.bandwidth() / 2)
    .attr("y", y(selectedData[metric]) - 10)
    .attr("text-anchor", "middle")
    .style("font-size", "18px")
    .style("fill", "#000000")
    .text("▼");
}
}

function drawAttendanceChart() {
  let svg = d3.select("#attendanceChart");
  svg.html("");

  let width = 500;
  let height = 350;
  let margin = { top: 30, right: 20, bottom: 50, left: 60 };

  let x = d3.scaleLinear()
    .domain(d3.extent(worldcup, d => d.Year))
    .range([margin.left, width - margin.right]);

  let y = d3.scaleLinear()
    .domain([0, d3.max(worldcup, d => d.Attendance)])
    .range([height - margin.bottom, margin.top]);

  // Axes
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).tickFormat(d3.format("d")));

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));

  // Line
  let line = d3.line()
    .x(d => x(d.Year))
    .y(d => y(d.Attendance));

  svg.append("path")
    .datum(worldcup)
    .attr("fill", "none")
    .attr("stroke", "#cc66ff")   // 💜 purple
    .attr("stroke-width", 3)
    .attr("d", line);

  // Dots
  svg.selectAll("circle")
  .data(worldcup)
  .enter()
  .append("circle")
  .attr("cx", d => x(d.Year))
  .attr("cy", d => y(d.Attendance))
  .attr("r", 5)
  .attr("fill", "#ff66cc")
  .on("mouseover", function(event, d) {
    d3.select("#tooltip")
      .style("display", "block")
      .style("left", (event.pageX + 10) + "px")
      .style("top", (event.pageY + 10) + "px")
      .html(`Year: ${d.Year}<br>Attendance: ${d.Attendance}`);
  })
  .on("mouseout", function() {
    d3.select("#tooltip").style("display", "none");
  })
  .on("click", function(event, d) {
    d3.select("#yearFilter").property("value", d.Year);
    d3.select("#yearFilter").dispatch("change");
  });
}

function drawWinnerChart() {
  let svg = d3.select("#winnerChart");
  svg.html("");

  let width = 500;
  let height = 350;
  let margin = { top: 30, right: 20, bottom: 80, left: 60 };

  let winnerCounts = Array.from(
    d3.rollup(worldcup, v => v.length, d => d.Winner),
    ([Winner, Count]) => ({ Winner, Count })
  );

  winnerCounts.sort((a, b) => b.Count - a.Count);

  let x = d3.scaleBand()
    .domain(winnerCounts.map(d => d.Winner))
    .range([margin.left, width - margin.right])
    .padding(0.25);

  let y = d3.scaleLinear()
    .domain([0, d3.max(winnerCounts, d => d.Count)])
    .range([height - margin.bottom, margin.top]);

  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x))
    .selectAll("text")
    .attr("transform", "rotate(-35)")
    .style("text-anchor", "end");

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5));

  svg.selectAll("rect")
    .data(winnerCounts)
    .enter()
    .append("rect")
    .attr("x", d => x(d.Winner))
    .attr("y", d => y(d.Count))
    .attr("width", x.bandwidth())
    .attr("height", d => height - margin.bottom - y(d.Count))
    .attr("fill", "#ff8fab")
.on("mouseover", function(event, d) {
  d3.select("#tooltip")
    .style("display", "block")
    .style("left", (event.pageX + 10) + "px")
    .style("top", (event.pageY + 10) + "px")
    .html(`${d.Winner}<br>Wins: ${d.Count}`);
})
.on("mouseout", function() {
  d3.select("#tooltip").style("display", "none");
});
    

  svg.append("text")
    .attr("x", width / 2)
    .attr("y", height - 10)
    .attr("text-anchor", "middle")
    .text("Winner");

  svg.append("text")
    .attr("transform", "rotate(-90)")
    .attr("x", -height / 2)
    .attr("y", 20)
    .attr("text-anchor", "middle")
    .text("Number of Wins");
}

function drawDonutChart(sortType = "default") {
  let svg = d3.select("#donutChart");
  svg.html("");

  let width = 500, height = 400, radius = Math.min(width, height) / 2 - 40;

  let g = svg.append("g")
    .attr("transform", `translate(${width/2},${height/2})`);

  // Count wins
  let data = Array.from(
    d3.rollup(worldcup, v => v.length, d => d.Winner),
    ([Winner, Count]) => ({ Winner, Count })
  );

  // 🔥 RECONFIGURE: sorting
  if (sortType === "winsDesc") {
    data.sort((a,b) => b.Count - a.Count);
  } else if (sortType === "nameAsc") {
    data.sort((a,b) => d3.ascending(a.Winner, b.Winner));
  }

  let color = d3.scaleOrdinal(d3.schemeSet3);

  let pie = d3.pie().value(d => d.Count);
  let arc = d3.arc().innerRadius(70).outerRadius(radius);

  g.selectAll("path")
    .data(pie(data))
    .enter()
    .append("path")
    .attr("d", arc)
    .attr("fill", d => color(d.data.Winner))
    .on("mouseover", function(event, d) {
      d3.select("#tooltip")
        .style("display", "block")
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY + 10) + "px")
        .html(`${d.data.Winner}<br>Wins: ${d.data.Count}`);
    })
    .on("mouseout", function() {
      d3.select("#tooltip").style("display", "none");
    });
}

function drawScatter() {
  let xVar = d3.select("#scatterX").property("value");
  let yVar = d3.select("#scatterY").property("value");

  let svg = d3.select("#scatterChart");
  svg.html("");

  let width = 500, height = 400;
  let margin = { top: 30, right: 20, bottom: 50, left: 60 };

  let x = d3.scaleLinear()
    .domain([0, d3.max(worldcup, d => d[xVar])])
    .range([margin.left, width - margin.right]);

  let y = d3.scaleLinear()
    .domain([0, d3.max(worldcup, d => d[yVar])])
    .range([height - margin.bottom, margin.top]);

  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x));

  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));

  svg.selectAll("circle")
    .data(worldcup)
    .enter()
    .append("circle")
    .attr("cx", d => x(d[xVar]))
    .attr("cy", d => y(d[yVar]))
    .attr("r", 6)
    .attr("fill", "#ff66cc")
    .on("mouseover", function(event, d) {
      d3.select("#tooltip")
        .style("display", "block")
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY + 10) + "px")
        .html(`Year: ${d.Year}<br>${xVar}: ${d[xVar]}<br>${yVar}: ${d[yVar]}`);
    })
    .on("mouseout", function() {
      d3.select("#tooltip").style("display", "none");
    });
}

drawChart("GoalsScored");
drawAttendanceChart();
drawWinnerChart();
drawDonutChart();
drawScatter();


d3.select("#metricSelect").on("change", function () {
  let selectedMetric = this.value;
  drawChart(selectedMetric);
});

d3.select("#donutSort").on("change", function() {
  drawDonutChart(this.value);
});

d3.selectAll("#scatterX, #scatterY").on("change", drawScatter);

  // Get unique years
let years = [...new Set(worldcup.map(d => d.Year))];

// Sort years
years.sort((a, b) => a - b);

// Select dropdown
let yearDropdown = d3.select("#yearFilter");

// Add options
yearDropdown
  .selectAll("option")
  .data(years)
  .enter()
  .append("option")
  .text(d => d)
  .attr("value", d => d);

yearDropdown.on("change", function () {
  let selectedYear = +this.value;

  drawChart(d3.select("#metricSelect").property("value"));

  // Filter matches for selected year
  let filteredMatches = matches.filter(d => d.Year === selectedYear);
  
  // Display matches
  let matchesDiv = d3.select("#matchesList");

  matchesDiv.html(""); // clear old data

  matchesDiv
  .selectAll("div")
  .data(filteredMatches)
  .enter()
  .append("div")
  .text(d => `${d.HomeTeamName} ${d.HomeTeamGoals} - ${d.AwayTeamGoals} ${d.AwayTeamName}`)
  .on("mouseover", function(event, d) {
  let tooltip = d3.select("#tooltip");

  tooltip
    .style("display", "block")
    .style("left", (event.pageX + 10) + "px")
    .style("top", (event.pageY + 10) + "px")
    .html(`
      ${d.HomeTeamName} vs ${d.AwayTeamName}<br>
      Score: ${d.HomeTeamGoals} - ${d.AwayTeamGoals}<br>
      City: ${d.City}
    `);
})
.on("mouseout", function() {
  d3.select("#tooltip").style("display", "none");
})
  .on("click", function(event, match) {

    d3.selectAll("#matchesList div").style("background-color", "#e6f2ff");
    d3.select(this).style("background-color", "#99c2ff");

    let matchPlayers = players.filter(p => p.MatchID === match.MatchID);

    let playersDiv = d3.select("#playersList");
    playersDiv.html("");

    playersDiv
      .selectAll("div")
      .data(matchPlayers)
      .enter()
      .append("div")
      .text(p => `${p.TeamInitials} - ${p.PlayerName} (${p.Position || "N/A"})`);
  });
});
yearDropdown.dispatch("change");

});