function rand(min=20,max=120){return Math.floor(Math.random()*(max-min+1))+min}
const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const vibrant = ['#ff6b6b','#ffd166','#6bf178','#6bd1ff','#c76bff','#ff8fb1','#ffb86b'];

// Line: Monthly Sales
const monthlySales = Array.from({length:12},()=>rand(200,1200));
new Chart(document.getElementById('chartLine'),{
  type:'line',
  data:{labels:months,datasets:[{label:'Sales',data:monthlySales,borderColor:vibrant[0],backgroundColor:'rgba(255,107,107,0.12)',tension:0.3,pointRadius:4,pointBackgroundColor:vibrant[0]}]},
  options:{responsive:true,plugins:{legend:{display:false}}}
});

// Bar: Sales by Region
const regions = ['North','South','East','West','Central'];
const regionValues = regions.map(()=>rand(500,3000));
new Chart(document.getElementById('chartBar'),{
  type:'bar',
  data:{labels:regions,datasets:[{label:'Sales',data:regionValues,backgroundColor:vibrant.slice(0,regions.length),borderRadius:6}]},
  options:{responsive:true,plugins:{legend:{display:false}},scales:{y:{beginAtZero:true}}}
});

// Pie: Product Category Share
const cats = ['Hardware','Software','Services','Accessories'];
const catVals = cats.map(()=>rand(10,60));
new Chart(document.getElementById('chartPie'),{
  type:'pie',
  data:{labels:cats,datasets:[{data:catVals,backgroundColor:['#ff6b6b','#ffd166','#6bf178','#6bd1ff']} ]},
  options:{responsive:true}
});

// Radar: Rep Performance
const reps = ['Alex','Maya','Chen','Priya','Sam'];
const repScores = reps.map(()=>rand(40,100));
new Chart(document.getElementById('chartRadar'),{
  type:'radar',
  data:{labels:reps,datasets:[{label:'Performance',data:repScores,backgroundColor:'rgba(199,107,255,0.18)',borderColor:'#c76bff',pointBackgroundColor:'#c76bff'}]},
  options:{responsive:true,scales:{r:{suggestedMin:0,suggestedMax:120}}}
});

// Doughnut: Revenue vs Target
const revenue = rand(50000,120000);
const target = 100000;
new Chart(document.getElementById('chartDoughnut'),{
  type:'doughnut',
  data:{labels:['Revenue','Remaining'],datasets:[{data:[revenue,Math.max(0,target-revenue)],backgroundColor:['#6bd1ff','#1f2937']} ]},
  options:{responsive:true,plugins:{legend:{position:'bottom'},tooltip:{callbacks:{label:function(ctx){let v=ctx.raw;return ctx.label+': '+v.toLocaleString();}}}}}
});
