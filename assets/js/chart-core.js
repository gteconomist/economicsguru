/* economicsguru.com — chart-core.js
 * Shared chart engine: dark GT theme, helpers, KPI render, range wiring,
 * data fetch/boot, and the standard 1100x500 branded PNG/CSV export.
 * Per-group page modules (assets/js/pages/<group>.js) register render
 * functions on window.EG_PAGES and call EG.boot(dataUrl, pageKey).
 */
window.EG = (function () {
  'use strict';

  // ---- Dark GT theme (chart-side colors) ----
  var T = {
    headline:'#B3A369', core:'#64CCC9', supercore:'#FFCD00', target:'#E04F39',
    food:'#A4D233', energy:'#E04F39', shelter:'#64CCC9', services:'#3A5DAE',
    gas:'#E04F39', energyAll:'#B3A369', momHead:'#B3A369', momCore:'#64CCC9',
    series:['#B3A369','#64CCC9','#E04F39','#3A5DAE','#A4D233','#5F249F','#FFCD00','#008C95'],
    grid:'rgba(255,255,255,.09)', tick:'#9fb1c2',
    tooltipBg:'#021526', tooltipText:'#ffffff',
    barFill:'rgba(255,255,255,.20)',
    heroGradTop:'rgba(179,163,105,.24)', heroGradBot:'rgba(179,163,105,0)',
    // export (1100x500) colors
    exBg:'#0a3357', exMuted:'#9fb1c2', exBrand:'#B3A369',
    exAxis:'#ffffff', exGrid:'rgba(255,255,255,.18)', exTitle:'#ffffff'
  };
  var FONT = "'Source Sans Pro', sans-serif";
  if (window.Chart) {
    Chart.defaults.font.family = FONT; Chart.defaults.color = T.tick;
    // Draw line datasets in front of bars (so a line over bars is never hidden).
    Chart.register({
      id: 'lineOnTop',
      beforeUpdate: function(chart){
        if (!chart || !chart.data || !chart.data.datasets) return;
        chart.data.datasets.forEach(function(ds){
          if (ds.order !== undefined) return;
          var t = ds.type || (chart.config && chart.config.type);
          ds.order = (t === 'line') ? 0 : 1;   // lower order draws on top
        });
      }
    });
    // ---- x-axis labels: anchor on the LATEST point, work backwards ----
    // Chart.js' autoSkip thins tick labels forward from the FIRST point, so the
    // most recent period often ends up unlabeled (Jun reading as the last label
    // when Jul is the last bar). This replaces it for every category x axis,
    // site-wide, on screen and in the PNG exports:
    //   1. if every label fits, label every point (a 12-month chart gets 12
    //      labels) — shrinking the tick font a little, never below MIN_FONT,
    //      rather than dropping a label on a narrow card;
    //   2. only when that fails, thin them at a round stride (2, 3, 4, 6, 12 ...
    //      periods; quarterly axes get a quarter-friendly set) sized to leave
    //      comfortable whitespace, walking BACKWARDS from the last point — so
    //      the latest period is always labeled and the cadence lands on the same
    //      month/quarter each year.
    // Skipped labels are blanked, not removed, so gridlines and the vertical
    // event-line / shading plugins still see every index.
    var STRIDES_M = [1,2,3,4,6,12,18,24,36,48,60,120,180,240,360,600,1200];
    var STRIDES_Q = [1,2,4,8,12,20,40,60,80,120,200,400];
    var MIN_FONT = 9;    // smallest tick font we'll shrink to in order to keep every label
    var FIT_MAX  = 14;   // ...and the most labels we'll shrink to fit (about a year of months)
    function anchorXTicks(scale){
      try{
        if(!scale || typeof scale.isHorizontal !== 'function' || !scale.isHorizontal()) return;
        scale.$edgeLab = null;                                     // see padEdgeLabels()
        var ticks = scale.ticks; if(!ticks || ticks.length < 3) return;
        var o = scale.options && scale.options.ticks; if(!o) return;
        if(o.autoSkip !== false) o.autoSkip = false;               // we do the thinning
        // maxTicksLimit also drives Chart.js' label-measuring sample; left set, it
        // reads the last label as 0-wide and clips it off the right edge.
        if(o.maxTicksLimit != null) o.maxTicksLimit = undefined;
        var avail = scale.width; if(!avail) return;
        var n = ticks.length, i;
        var f = o.font, size = (f && f.size) || Chart.defaults.font.size || 12;
        if(f && typeof f.size === 'number'){                       // undo any earlier shrink
          if(scale.$xFont == null) scale.$xFont = f.size;
          size = scale.$xFont; if(f.size !== size) f.size = size;
        }
        var txt = [];
        for(i=0;i<n;i++){ var L = ticks[i].label; if(L == null) L = '';
          txt.push(Array.isArray(L) ? L.join(' ') : String(L)); }
        // Daily/weekly series carry full-date labels ('Oct 7, 2026') for hover + CSV.
        // On the axis, show 'Mon YY' at the first point of each month only, then
        // thin those month marks exactly as a monthly axis would.
        if(FULL_RE.test(txt[n-1]) && FULL_RE.test(txt[0])){
          var cand = [], lastKey = null;
          for(i=0;i<n;i++){ var k = FULL_RE.exec(txt[i]); if(!k){ ticks[i].label=''; continue; }
            var key = k[3]+'-'+k[1];
            if(key !== lastKey && i > 0){ cand.push(i); }   // i>0: a partial first month gets no label
            lastKey = key; ticks[i].label = ''; }
          if(!cand.length) cand.push(n-1);
          var mtxt = cand.map(function(ci){ return labMonth(txt[ci]); });
          var cx = scale.ctx, pf = cx.font, mw = 0;
          cx.font = (f && f.weight ? f.weight+' ' : '') + size + 'px ' +
                    ((f && f.family) || Chart.defaults.font.family || 'sans-serif');
          for(i=0;i<mtxt.length;i++){ var mm = cx.measureText(mtxt[i]).width; if(mm > mw) mw = mm; }
          cx.font = pf;
          var cn = cand.length, mstride = 1;
          if(cn * (mw + Math.max(5, size*0.6)) > avail){
            if(cn <= FIT_MAX && f && typeof f.size === 'number'){
              var mfit = Math.floor((avail / (cn * (mw/size + 0.55))) * 2) / 2;
              if(mfit > size) mfit = size;
              if(mfit >= MIN_FONT){ f.size = mfit; }
              else mstride = 0;
            } else mstride = 0;
            if(!mstride){
              var mbudget = Math.max(2, Math.floor(avail / (mw*1.9)));
              var mneed = Math.ceil(cn / mbudget);
              for(i=0;i<STRIDES_M.length;i++){ if(STRIDES_M[i] >= mneed){ mstride = STRIDES_M[i]; break; } }
              if(!mstride) mstride = mneed;
            }
          }
          var firstShown = cn-1;
          for(i = cn-1; i >= 0; i -= mstride){ ticks[cand[i]].label = mtxt[i]; firstShown = i; }   // newest month first
          scale.$edgeLab = { n:n, last:cand[cn-1], lastTxt:mtxt[cn-1], first:cand[firstShown], firstTxt:mtxt[firstShown] };
          return;
        }
        var ctx = scale.ctx, prev = ctx.font, wide = 0;
        ctx.font = (f && f.weight ? f.weight+' ' : '') + size + 'px ' +
                   ((f && f.family) || Chart.defaults.font.family || 'sans-serif');
        for(i=0;i<n;i++){ var m = ctx.measureText(txt[i]).width; if(m > wide) wide = m; }
        ctx.font = prev;
        if(!wide) return;
        var per = wide/size;                                       // label width per px of font
        if(n * (wide + Math.max(5, size*0.6)) <= avail) return;    // 1. everything fits as-is
        if(n <= FIT_MAX && f && typeof f.size === 'number'){        //    ...or fits a bit smaller
          var fit = Math.floor((avail / (n * (per + 0.55))) * 2) / 2;
          if(fit > size) fit = size;
          if(fit >= MIN_FONT){ f.size = fit; return; }
        }
        var budget = Math.max(2, Math.floor(avail / (wide*1.9)));  // 2. thin, comfortably
        var need = Math.ceil(n / budget);
        var nice = /^Q[1-4]/.test(txt[n-1]) ? STRIDES_Q : STRIDES_M, stride = 0;
        for(i=0;i<nice.length;i++){ if(nice[i] >= need){ stride = nice[i]; break; } }
        if(!stride) stride = need;
        var keep = {};
        for(i = n-1; i >= 0; i -= stride) keep[i] = 1;             // <- newest first, walk back
        for(i = 0; i < n; i++){ if(!keep[i]) ticks[i].label = ''; }
      }catch(e){ /* tick cosmetics must never break a chart */ }
    }
    Chart.defaults.scales.category.afterTickToLabelConversion = anchorXTicks;

    // On a daily/weekly axis the month marks sit a few points in from each end
    // ('Dec 26' is drawn at Dec 1, days before the last point), while the end ticks
    // themselves are blank. Chart.js sizes the axis's side padding from the end
    // ticks only, so it reserves nothing and the newest label ran off the right
    // edge whenever no right-hand y axis happened to make room (single-axis charts,
    // or a dual-axis chart with the right axis toggled off). Reserve what the
    // outermost drawn labels actually need.
    function padEdgeLabels(scale){
      try{
        var e = scale.$edgeLab; if(!e || !scale.isHorizontal() || e.n < 2) return;
        var o = scale.options.ticks, f = o && o.font, size = (f && f.size) || Chart.defaults.font.size || 12;
        var W = scale.width; if(!W) return;
        var cx = scale.ctx, pf = cx.font;
        cx.font = (f && f.weight ? f.weight+' ' : '') + size + 'px ' +
                  ((f && f.family) || Chart.defaults.font.family || 'sans-serif');
        var wl = cx.measureText(e.lastTxt).width, wf = cx.measureText(e.firstTxt).width;
        cx.font = pf;
        var slack = Math.max(3, size*0.3);
        var needR = wl/2 + slack - (e.n-1-e.last)/(e.n-1) * W;
        var needL = wf/2 + slack - e.first/(e.n-1) * W;
        if(needR > (scale.paddingRight||0)) scale.paddingRight = Math.ceil(needR);
        if(needL > (scale.paddingLeft||0))  scale.paddingLeft  = Math.ceil(needL);
      }catch(err){ /* tick cosmetics must never break a chart */ }
    }
    Chart.defaults.scales.category.afterFit = padEdgeLabels;

    // Vertical event lines at named dates (e.g. debt-trillion crossings, QE/QT).
    // Per-chart config via options.plugins.verticalEventLines = {events, origDates}.
    Chart.register({
      id:'verticalEventLines', defaults:{events:[], origDates:[]},
      afterDatasetsDraw:function(chart,_a,options){
        var events=options&&options.events, dates=options&&options.origDates;
        if(!events||!events.length||!dates||!dates.length) return;
        var ctx=chart.ctx, area=chart.chartArea, xs=chart.scales&&chart.scales.x;
        if(!area||!xs) return; ctx.save();
        events.forEach(function(ev){
          var idx=-1,i; for(i=0;i<dates.length;i++){ if(dates[i]>=ev.date){idx=i;break;} }
          if(idx<0) return; var x=xs.getPixelForValue(idx);
          if(x<area.left||x>area.right) return;
          ctx.strokeStyle=ev.color||'#E04F39'; ctx.lineWidth=ev.lineWidth||1.25;
          ctx.setLineDash(ev.dash||[]);
          ctx.beginPath(); ctx.moveTo(x,area.top); ctx.lineTo(x,area.bottom); ctx.stroke();
        });
        ctx.restore();
      }
    });
    // Shaded vertical regions (e.g. recessions, presidential terms).
    // Per-chart config via options.plugins.politicalShading = {regions, origDates}.
    Chart.register({
      id:'politicalShading', defaults:{regions:[], origDates:[]},
      beforeDatasetsDraw:function(chart,_a,options){
        var regions=options&&options.regions, dates=options&&options.origDates;
        if(!regions||!regions.length||!dates||!dates.length) return;
        var ctx=chart.ctx, area=chart.chartArea, xs=chart.scales&&chart.scales.x;
        if(!area||!xs) return; ctx.save();
        regions.forEach(function(rg){
          var i0=0; while(i0<dates.length&&dates[i0]<rg.start) i0++;
          if(i0>=dates.length) return;
          var i1; if(rg.end==null){ i1=dates.length-1; } else { i1=i0; while(i1<dates.length-1&&dates[i1+1]<=rg.end) i1++; }
          var x0=xs.getPixelForValue(i0), x1=xs.getPixelForValue(i1);
          var left=Math.max(area.left,Math.min(x0,x1)), right=Math.min(area.right,Math.max(x0,x1));
          if(right<=left) return;
          ctx.globalAlpha=rg.alpha!=null?rg.alpha:0.18; ctx.fillStyle=rg.color;
          ctx.fillRect(left,area.top,right-left,area.bottom-area.top);
        });
        ctx.globalAlpha=1; ctx.restore();
      }
    });
    // Dual-axis charts: when every series on one y axis has been toggled off in the
    // legend, hide that axis instead of leaving an empty scale (Chart.js otherwise
    // pins it to a meaningless $0-$1 range). If that leaves only a right-hand axis,
    // move it to the left and give it the left axis's gridlines, so the chart reads
    // like an ordinary single-axis chart. Everything is undone from the originals
    // on each update, so re-enabling a series restores the two-axis layout.
    // Runs for the on-screen charts AND the 1100x500 exports (exportData drops the
    // hidden datasets, so the export chart sees the same state).
    Chart.register({
      id:'autoYAxes',
      beforeLayout:function(chart){
        try{
          var ys = Object.keys(chart.scales).map(function(k){ return chart.scales[k]; })
                     .filter(function(s){ return s && s.axis === 'y'; });
          if(ys.length < 2) return;
          ys.forEach(function(s){
            var o = s.options;
            if(!s.$axOrig) s.$axOrig = { position:o.position, display:o.display,
                                         grid:(o.grid ? o.grid.display : undefined) };
            var g = s.$axOrig;
            if(g.position != null){ o.position = g.position; s.position = g.position; }
            if(g.display  != null){ o.display  = g.display; }
            if(o.grid && g.grid != null){ o.grid.display = g.grid; }
            s.$live = (g.display !== false) && s.getMatchingVisibleMetas().length > 0;
          });
          var live = ys.filter(function(s){ return s.$live; });
          if(!live.length || live.length === ys.length) return;   // nothing or everything hidden: leave as built
          ys.forEach(function(s){ if(!s.$live) s.options.display = false; });
          var onLeft = live.some(function(s){ return s.options.position === 'left'; });
          if(!onLeft){
            var s0 = live[0];
            s0.options.position = 'left'; s0.position = 'left';
            if(s0.options.grid) s0.options.grid.display = true;
          }
        }catch(e){ /* axis cosmetics must never break a chart */ }
      }
    });
    // Keep each card's title and subtitle in step with its legend (see ttSync).
    Chart.register({
      id:'legendTitles',
      beforeUpdate:function(chart){
        try{ ttSync(chart); }catch(e){ /* wording must never break a chart */ }
      }
    });
  }

  // ---- titles that follow the legend -------------------------------------------
  // A card's title (.ct) and subtitle (.cs) are written for the chart as it first
  // appears ("Bitcoin vs. Gold", "... (left axis) vs. ... (right axis)"). When a
  // reader switches a series off in the legend, the wording is rebuilt to match
  // what is still showing — on the page, and so in the PNG exports and the
  // PowerPoint add-in, which read the card. Switching everything back on restores
  // the original wording exactly. Download file names never change.
  //
  // Two sources of wording, tried in this order:
  //   1. TITLE_ALTS[canvasId] below — hand-written, for charts where the
  //      automatic result reads badly.
  //   2. Automatic: a "A vs. B" / "A & B" title whose pieces can be matched to
  //      legend labels, and a subtitle whose pieces carry "(left)" / "(right)".
  //      When the pieces cannot be matched with confidence the wording is left alone.
  //
  // TITLE_ALTS entry:  canvasId: { t:'title template', s:'subtitle template', one:{...} }
  //   Template: text in {braces} belongs to a series and disappears with it; text
  //   outside braces always stays, except the joiner between two braces, which
  //   goes when either side goes.
  //     {Gold}                    tied to the series whose legend label contains "gold"
  //     {Policy rate|Fed funds}   shows "Policy rate", tied to the "Fed funds" series
  //     {Unemployment|U-3+U-6}    stays while EITHER series is showing
  //     {Level|@left} {Growth|@right}   tied to everything on that y axis
  //     {Total|#0}                tied to the first series (0-based position)
  //   one: wording used when exactly ONE series is left, keyed by a piece of its
  //   legend label:  one:{ 'gold':{ t:'Gold', s:'Spot price, $/oz' } }
  //   Leave out t or s to let the automatic rule handle that line.
  var TITLE_ALTS = {
    // ---- Labor ----
    cUrLfp:        { t:'{Unemployment|Unemployment+U-6} & {Participation}' },
    cJobs12m:      { t:'12-Month Job Growth — {Health Care} vs. {Everything Else|All other+Total nonfarm}',
                     one:{ 'total nonfarm':{ t:'12-Month Job Growth — Total Nonfarm' }, 'all other':{ t:'12-Month Job Growth — Excluding Health Care' } } },
    cJolts:        { t:'JOLTS — {Openings}, {Hires}, {Quits}' },
    cWages:        { t:'{Wages|earnings} & {Hours|hours}' },
    // ---- Markets ----
    cCmGoldSilver: { one:{ 'gold':{ s:'Spot price, $/oz' }, 'silver':{ s:'Spot price, $/oz' } } },
    cCmCrude:      { one:{ 'wti':{ s:'Spot price, $/barrel — U.S. benchmark' }, 'brent':{ s:'Spot price, $/barrel — international benchmark' } } },
    cTrFfrVs10y:   { s:'{Policy rate|Fed funds} vs. {long-term market yield|10-year}' },
    cTrCredit:     { one:{ 'high yield':{ t:'High-Yield Corporate Credit Spread' }, 'investment grade':{ t:'Investment-Grade Corporate Credit Spread' } } },
    cEqNdqRut:     { s:'{Tech-heavy large caps|Nasdaq} vs. {small caps|Russell}' },
    cEqRebased:    { s:'{S&P 500}, {Nasdaq}, {Dow} & {Russell 2000}, each = 100 at start of window' },
    // ---- Counties ----
    cCtyUr:        { s:'Monthly, not seasonally adjusted — {county|#0} vs. {Georgia} vs. {U.S.|United States}' },
    cCtyWage:      { s:'Annual average, all covered employment — {county|#0} vs. {Georgia} vs. {U.S.|United States}' },
    cCtyIncome:    { s:'Annual, current dollars — {county|#0} vs. {Georgia} vs. {U.S.|United States}' },
    cCtyPop:       { one:{ 'growth':{ t:'Population Growth', s:'Annual estimates — growth rate' } } },
    cCtyPermits:   { s:'Housing units authorized per year — {single-family} vs. {multi-family}, stacked' },
    cCtyHomeValue: { one:{ 'median home value':{ t:'Median Home Value', s:'Median home value' },
                           'affordable':{ t:'Home Price Affordable at 30% of Income', s:'The price affordable at 30% of median income' },
                           'median hh income':{ t:'Median Household Income', s:'Median household income' } } },
    cCtyRent:      { one:{ 'median gross rent':{ t:'Median Gross Rent', s:'Median gross rent' },
                           'affordable':{ t:'Rent Affordable at 30% of Income', s:'Rent affordable at 30% of median income' },
                           'rent burden':{ t:'Rent Burden', s:'Rent burden, percent' } } },
    // ---- Housing ----
    cNhMedianPrice:{ one:{ 'median':{ s:'NSA, USD' }, 'average':{ s:'NSA, USD' } } },
    cNhRegional:   { s:'SAAR — {Northeast|#3}, {Midwest|#2}, {South|#0}, {West|#1}' },
    cNhNahbRegional:{ s:'Regional builder sentiment, 3-month moving average (as NAHB reports it) — {Northeast|#3}, {Midwest|#2}, {South|#0}, {West|#1}' },
    cPsStartsVsComp:{ one:{ 'pipeline gap':{ t:'Pipeline Gap — Starts Minus Completions', s:'Total SAAR, starts minus completions' } } },
    cPsPvsS:       { one:{ 'permits':{ s:'Total SAAR' }, 'starts':{ s:'Total SAAR' } } },
    cPsYoy:        { s:'{Permits} and {starts}, total SAAR — cycle indicator' },
    cRentYoy:      { s:'Apartment List national rent estimate, NSA{; CPI rent of primary residence for comparison|CPI rent}',
                     one:{ 'cpi rent':{ t:'CPI Rent — Year-over-Year % Change', s:'CPI rent of primary residence, SA' } } },
    cRentLevel:    { s:'Dollars per month, NSA — {U.S.|United States}, {Atlanta metro}, {Georgia}' },
    cRentYoyAtl:   { t:'Rent Growth — {U.S.|United States} vs. {Atlanta} vs. {Georgia}' },
    cMaGoldenHandcuff:{ t:'“Golden Handcuff”: {Market Rate|30-year} vs {Effective Rate on Outstanding Debt|Effective rate}',
                     s:'Monthly; {30Y PMMS|30-year} vs {effective rate on outstanding mortgage debt|Effective rate}' },
    // ---- GDP ----
    cGdpVsGdi:     { one:{ 'gdp yoy':{ s:'Real GDP' }, 'gdi yoy':{ s:'Real GDI' } } },
    cGdpAiContrib: { t:'{AI-Related Investment|Information processing+Software} vs. {Consumer Spending} — Contributions to GDP Growth',
                     s:'Percentage points of real GDP growth at an annual rate; {information processing equipment + software|Information processing+Software} vs. {personal consumption|Consumer spending}' },
    cGdpProductivity:{ s:'{Non-farm business} and {manufacturing}; % change at annual rate' },
    // ---- Industry ----
    cIndSurveysIsmSvcInventories:{ t:'ISM Services — {Inventories|Inventories (} vs. {Inventory Sentiment}' },
    cIndSurveysPmiComposite:{ one:{ 'manufacturing':{ t:'ISM Manufacturing PMI', s:'ISM Manufacturing total, with the 50 threshold' },
                                    'services':{ t:'ISM Services PMI', s:'ISM Services composite, with the 50 threshold' } } },
    cIndMfgIpIndex:{ s:'Index 2017=100, SA — {total industrial production|Total} and {manufacturing}' },
    cIndMfgCoreCapexLevels:{ s:'Nondefense capital goods excluding aircraft, value of {shipments} and {new orders}, $ billions, SA — data since 1992; gray bands = NBER recessions' },
    cIndMfgAdvanceDurable:{ one:{ 'defense (right':{ s:'Census M3 advance report, SA, MoM %' } } },
    cIndMfgElectricity:{ one:{ 'cpi':{ t:'CPI: Electricity', s:'CPI electricity index, 1982-84=100' } } },
    // ---- Inflation ----
    cYoy:          { t:'{Headline|#0} · {Core|#1} · {Supercore|#2}' },
    cVintage:      { t:'CPI: {1970s|1971} vs. {Now|2018}' },
    cPceComp:      { s:'Year-over-year: {goods}, {services}, {supercore}, {energy}' },
    // ---- Energy ----
    cEnGenCpi:     { one:{ 'cpi':{ t:'CPI: Electricity', s:'CPI electricity index, 1982-84=100' } } },
    cEnDataCenter: { one:{ 'electric power':{ t:'Electric Power Construction Spending', s:'Private construction put in place, seasonally adjusted annual rate, $ billions' } } },
    cEnPrices:     { t:'{Oil|Brent} & {Fuel|gasoline+diesel} Prices',
                     one:{ 'brent':{ t:'Brent Crude Oil Price' }, 'gasoline':{ t:'Regular Gasoline Price', s:'U.S. retail regular gasoline, $/gallon' },
                           'diesel':{ t:'Diesel Price', s:'U.S. retail diesel, $/gallon' } } },
    cEnSprPrice:   { t:'{SPR Stocks} vs. {the Price of Oil|WTI}' },
    cEnGasStorage: { t:'{Natural Gas in Storage|Working gas} vs. {5-Year Range|5-yr}' },
    cEnCrudeStocks:{ t:'{Commercial Crude Inventories|Crude stocks} vs. {5-Year Range|5-yr}' },
    // ---- Consumer ----
    cCsIncomeReal: { t:'{Personal Income|income+disposable} & {Consumption} — Real MoM' },
    cCsRevolving:  { t:'Revolving Consumer Credit — {Total|Revolving credit} & {YoY %|YoY}',
                     s:'{Total revolving credit ($T, SA)|Revolving credit}; {YoY % change|YoY}' },
    cCsCreditChange:{ s:'Stacked bars, $B SA: monthly change in {revolving|#0} & {nonrevolving|#1} consumer credit' },
    cCsDelinquency:{ s:'{Credit card}, {mortgage}, {auto}, {student} — % of category balance, quarterly' },
    cCsAutoAbs:    { t:'Auto Loan Delinquencies — 60+ Days, {Prime|#1} vs. {Subprime|#0}' },
    cCsRetailMom:  { one:{ 'yoy':{ t:'Retail Sales — Year-over-Year Change', s:'Total retail sales, YoY %' } } },
    // ---- Leading indicators ----
    cTriIndex:     { t:'{Leading}, {Coincident} & {Lagging} Indexes',
                     one:{ 'leading':{ t:'Leading Index' }, 'coincident':{ t:'Coincident Index' }, 'lagging':{ t:'Lagging Index' } } },
    // ---- Government ----
    cGovEmp:       { one:{ 'federal':{ t:'Federal Government Employment', s:'Millions of workers' },
                           'state':{ t:'State + Local Government Employment', s:'Millions of workers' } } },
    cGovOutRcpt:   { t:'Federal {Outlays} vs. {Receipts}',
                     one:{ 'outlays':{ s:'Trailing-12-month sum, $B' }, 'receipts':{ s:'Trailing-12-month sum, $B' } } },
    cGovWealthLevels:{ t:'{Top-10% Household Assets|Top 10%+of which} vs. {Federal Debt}' }
  };

  var AX_WORD = /\(([^()]*?),\s*(?:left|right)(?:\s+axis)?\)|\s*\((?:left|right)(?:\s+axis)?\)|\s+on (?:the )?(?:left|right)(?:[- ]hand)?(?:\s+axis)?\b|\s+(?:left|right)\s+axis\b/gi;
  function ttNorm(s){ return String(s == null ? '' : s).replace(/\s+/g,' ').trim(); }
  // remove "(left)", "(right axis)", "($, left)" -> "($)", "dual axis" notes
  function stripAxisWords(s){
    return ttNorm(String(s)
      .replace(AX_WORD, function(m, inner){ return inner ? '(' + inner + ')' : ''; })
      .replace(/\s*\((?:different scales|dual axis)\)/gi, '')
      .replace(/^\s*dual axis\s*[—–:-]\s*/i, '')
      .replace(/\s*[—–,;]\s*dual axis\b/gi, ''));
  }
  function ttTidy(s){
    s = ttNorm(s).replace(/\s+([,;:])/g, '$1').replace(/^[\s—–,;:&·-]+/, '').replace(/[\s—–,;:&·-]+$/, '');
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }
  function ttWords(s){
    return ttNorm(s).toLowerCase().replace(/\([^)]*\)/g, ' ').split(/[^a-z0-9%+.$-]+/).map(function(w){
      w = w.replace(/^[.-]+|[.-]+$/g, '');
      if(/ies$/.test(w)) return w.slice(0, -3) + 'y';
      return (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) ? w.slice(0, -1) : w;
    }).filter(function(w){ return w && !TT_STOP[w]; });
  }
  var TT_STOP = { the:1, of:1, and:1, vs:1, a:1, an:1, to:1, 'in':1, by:1, 'for':1, total:1, all:1 };
  // A flat reference line (0% line, "50 = neutral", a long-run average) is not a
  // series a title would name.
  function ttIsRef(ds){
    var d = ds && ds.data, first, n = 0, i, v;
    if(!d || !d.length) return false;
    for(i = 0; i < d.length; i++){ v = d[i]; if(v == null) continue;
      if(typeof v !== 'number') return false;
      if(!n){ first = v; } else if(v !== first){ return false; }
      n++; }
    return n > 1;
  }
  // What the legend currently says about a chart.
  function ttState(chart){
    var sets = (chart.data && chart.data.datasets) || [], st = { ds:[], dropped:0, shown:[], axBase:{}, axLive:{} };
    sets.forEach(function(d, i){
      var ax = d.yAxisID || 'y', vis = chart.isDatasetVisible(i);
      var o = { i:i, label:ttNorm(d.label), lc:ttNorm(d.label).toLowerCase(), axis:ax, vis:vis,
                base:!d.hidden, ref:ttIsRef(d), named:!d.egNoLegend };
      o.words = ttWords(o.label);
      st.ds.push(o);
      if(o.ref) return;
      if(o.base) st.axBase[ax] = 1;
      if(vis) st.axLive[ax] = 1;
      if(!o.named) return;
      if(o.base && !vis) st.dropped++;
      if(vis) st.shown.push(o);
    });
    st.nBase = Object.keys(st.axBase).length; st.nLive = Object.keys(st.axLive).length;
    st.oneAxis = st.nBase > 1 && st.nLive <= 1;
    return st;
  }
  function ttAxisSide(chart, id){
    var s = chart.scales && chart.scales[id];
    if(s && s.$axOrig && s.$axOrig.position) return s.$axOrig.position;
    var o = chart.options && chart.options.scales && chart.options.scales[id];
    return (o && o.position) || (id === 'y' ? 'left' : 'right');
  }
  // Is the series (or axis) a {piece} is tied to still showing?
  function ttRefLive(ref, st, chart){
    var hit = false, live = false;
    String(ref).split('+').forEach(function(r){
      r = ttNorm(r).toLowerCase(); if(!r) return;
      if(r.charAt(0) === '@'){
        var side = r.slice(1);
        st.ds.forEach(function(d){ if(d.ref) return;
          if(ttAxisSide(chart, d.axis) === side){ hit = true; if(d.vis) live = true; } });
      } else if(r.charAt(0) === '#'){
        var d0 = st.ds[+r.slice(1)]; if(d0){ hit = true; if(d0.vis) live = true; }
      } else {
        st.ds.forEach(function(d){ if(d.lc.indexOf(r) > -1){ hit = true; if(d.vis) live = true; } });
      }
    });
    return hit ? live : true;          // tied to nothing we can find: leave it in
  }
  function ttParse(tpl){
    var out = [], re = /\{([^{}]*)\}/g, m, last = 0;
    while((m = re.exec(tpl))){
      if(m.index > last) out.push(tpl.slice(last, m.index));
      var p = m[1].split('|'); out.push({ text:p[0], ref:(p.length > 1 ? p.slice(1).join('|') : p[0]) });
      last = re.lastIndex;
    }
    if(last < tpl.length) out.push(tpl.slice(last));
    return out;
  }
  // Render a template for the current legend state; null = nothing sensible to say.
  function ttRender(tpl, st, chart){
    var toks = ttParse(tpl), parts = [], lead = '', trail = '', i, t;
    for(i = 0; i < toks.length; i++){ t = toks[i];
      if(typeof t === 'string'){
        if(!parts.length) lead += t; else parts[parts.length-1].after += t;
      } else parts.push({ text:t.text, keep:ttRefLive(t.ref, st, chart), after:'' });
    }
    if(!parts.length) return tpl;
    trail = parts[parts.length-1].after; parts[parts.length-1].after = '';
    var kept = parts.filter(function(p){ return p.keep; });
    if(!kept.length) return /[A-Za-z0-9]/.test(lead + trail) ? lead + trail : null;
    var lastJoin = parts.length > 1 ? parts[parts.length-2].after : '';
    var s = lead;
    kept.forEach(function(p, k){
      if(k){
        var j = parts[parts.indexOf(p) - 1].after;                 // the joiner just before this piece
        if(k === kept.length-1 && /^\s*,\s*$/.test(j) && /&|\band\b/.test(lastJoin)) j = lastJoin;
        s += j;
      }
      s += p.text;
    });
    return s + trail;
  }
  // ---- automatic templates ----
  var TT_LIST = /(\s+vs\.?\s+|\s+&\s+|\s+and\s+)/i;
  function ttAutoTitle(title, st){
    var named = st.ds.filter(function(d){ return d.named && !d.ref; });
    if(named.length < 2) return null;
    var segs = title.split(/(\s+[—–]\s+|:\s+)/), si = -1, i;
    for(i = 0; i < segs.length; i += 2){ if(TT_LIST.test(segs[i])){ si = i; break; } }
    if(si < 0) return null;
    var seg = segs[si], post = '';
    var pm = /^(.*\S)(\s+\([^()]*\))$/.exec(seg);                   // "... (Rebased to 100)"
    if(pm && !TT_LIST.test(pm[2])){ seg = pm[1]; post = pm[2]; }
    var isVs = /\svs\.?\s/i.test(seg);
    var bits = seg.split(isVs ? TT_LIST : /(\s+vs\.?\s+|\s+&\s+|\s+and\s+|,\s+)/i), items = [], joins = [];
    for(i = 0; i < bits.length; i++){ if(i % 2) joins.push(bits[i]); else items.push(bits[i]); }
    if(isVs){
      var lastI = items[items.length-1], cm = /^(.*?)(,\s+.*)$/.exec(lastI);  // "Services, Indexed"
      if(cm){ items[items.length-1] = cm[1]; post = cm[2] + post; }
      if(items.some(function(it){ return it.indexOf(',') > -1; })) return null;
    }
    function match(item){
      var w = ttWords(item); if(!w.length) return [];
      var all = named.filter(function(d){ return w.every(function(x){ return d.words.indexOf(x) > -1; }); });
      if(all.length) return all;
      // otherwise the series sharing the most words with the piece (ties all count)
      var best = 0, sc = named.map(function(d){ var n = w.filter(function(x){ return d.words.indexOf(x) > -1; }).length; if(n > best) best = n; return n; });
      return best ? named.filter(function(d, k){ return sc[k] === best; }) : [];
    }
    var hits = items.map(match);
    if(hits.some(function(h){ return !h.length; })) return null;
    // every series the chart opens with must belong to some piece of the title
    var covered = {}; hits.forEach(function(h){ h.forEach(function(d){ covered[d.i] = 1; }); });
    if(named.some(function(d){ return d.base && !covered[d.i]; })) return null;
    // "Full-Time vs Part-Time Employment", "Median & Average Sales Price": words that
    // trail the last piece but describe every piece are carried to the others.
    var tail = '', lastW = ttNorm(items[items.length-1]).split(' ');
    var shorter = items.slice(0, -1).some(function(it){ return ttNorm(it).split(' ').length < lastW.length; });
    if(shorter && lastW.length > 1){
      var tw = lastW.slice(1), own = 0, shared = 0;
      tw.forEach(function(wd){
        var k = ttWords(wd)[0]; if(!k){ shared++; return; }
        // a word that describes every piece is in every series' label, or in none of them
        var n = named.filter(function(d){ return d.base && d.words.indexOf(k) > -1; }).length;
        var nb = named.filter(function(d){ return d.base; }).length;
        if(n === 0 || n === nb) shared++; else own++;
      });
      if(own && shared) return null;                                // can't tell: leave the title alone
      if(shared){ tail = ' ' + tw.join(' '); items[items.length-1] = lastW[0]; }
    }
    var tpl = segs.slice(0, si).join('');
    items.forEach(function(it, k){
      tpl += '{' + it + '|' + hits[k].map(function(d){ return '#' + d.i; }).join('+') + '}';
      if(k < items.length-1) tpl += joins[k];
    });
    // a carried tail must follow whichever piece ends up last, so it sits outside the braces
    return tpl + tail + post + segs.slice(si+1).join('');
  }
  var TT_AXM = /\((?:[^()]*?,\s*)?(left|right)(?:\s+axis)?\)/gi;
  function ttAutoSub(sub, st){
    if(st.nBase < 2) return null;
    var ms = [], m; TT_AXM.lastIndex = 0;
    while((m = TT_AXM.exec(sub))) ms.push({ side:m[1].toLowerCase(), a:m.index, b:TT_AXM.lastIndex });
    if(ms.length === 0){                                           // "...; income on the right axis"
      var om = /\bon (?:the )?(left|right)(?:[- ]hand)?(?:\s+axis)?\b/i.exec(sub);
      if(om && sub.toLowerCase().split(om[1].toLowerCase()).length === 2) ms.push({ side:om[1].toLowerCase(), a:om.index, b:om.index + om[0].length });
    }
    if(ms.length === 1){
      // one clause is about one axis: it goes when that axis goes
      var h1 = sub.slice(0, ms[0].a), c1 = Math.max(h1.lastIndexOf(' — '), h1.lastIndexOf(' – '), h1.lastIndexOf('; '));
      if(c1 < 0) return null;
      var rest = sub.slice(ms[0].b), c2 = rest.search(/;\s|\s[—–]\s/);
      var endC = c2 < 0 ? sub.length : ms[0].b + c2;
      return sub.slice(0, c1) + '{' + sub.slice(c1, endC) + '|@' + ms[0].side + '}' + sub.slice(endC);
    }
    if(ms.length !== 2 || ms[0].side === ms[1].side) return null;
    var between = sub.slice(ms[0].b, ms[1].a);
    var jm = /^(\s+vs\.?\s+|\s*;\s+|\s+&\s+|\s+and\s+|\s*,\s+|\s+[—–]\s+)/i.exec(between);
    if(!jm) return null;
    var head = sub.slice(0, ms[0].a), cut = Math.max(head.lastIndexOf(' — '), head.lastIndexOf(' – '), head.lastIndexOf('; '));
    var pre = cut < 0 ? '' : head.slice(0, cut + (head.charAt(cut) === ';' ? 2 : 3));
    return pre + '{' + sub.slice(pre.length, ms[0].b) + '|@' + ms[0].side + '}' + jm[1] +
           '{' + sub.slice(ms[0].b + jm[1].length, ms[1].b) + '|@' + ms[1].side + '}' + sub.slice(ms[1].b);
  }
  // Wording for the current legend state: {t, s}; a null field means "as written".
  function ttCompute(chart, title, sub){
    var st = ttState(chart), out = { t:null, s:null, st:st };
    if(!st.dropped || !st.shown.length) return out;
    var id = chart.canvas && chart.canvas.id, alt = TITLE_ALTS[id] || {}, one = null;
    var real = st.shown.filter(function(d){ return !d.ref; });
    if(alt.one && real.length === 1){
      Object.keys(alt.one).some(function(k){
        var kk = k.toLowerCase(), hit = kk.charAt(0) === '#' ? (+kk.slice(1) === real[0].i) : real[0].lc.indexOf(kk) > -1;
        if(hit) one = alt.one[k]; return hit; });
    }
    var tt = (one && one.t != null) ? one.t : null, ss = (one && one.s != null) ? one.s : null;
    if(tt == null){ var tT = alt.t != null ? alt.t : ttAutoTitle(title, st); if(tT != null) tt = ttRender(tT, st, chart); }
    if(ss == null){ var sT = alt.s != null ? alt.s : ttAutoSub(sub, st);     if(sT != null) ss = ttRender(sT, st, chart); }
    if(ss == null && st.oneAxis) ss = sub;                          // still drop "(left axis)" notes
    if(tt != null){ tt = ttTidy(st.oneAxis ? stripAxisWords(tt) : tt); }
    if(ss != null){ ss = ttTidy(st.oneAxis ? stripAxisWords(ss) : ss); }
    out.t = (tt && tt !== ttNorm(title)) ? tt : null;
    out.s = (ss && ss !== ttNorm(sub)) ? ss : null;
    return out;
  }
  function ttCard(chart){
    var c = chart && chart.canvas;
    return (c && c.isConnected && c.closest) ? c.closest('.card,.hero-card') : null;
  }
  // Put the card's own wording back (also called before a page redraws its charts).
  function ttRestore(card){
    var k = card && card.$egTitles; if(!k) return;
    var ct = card.querySelector('.ct'), cs = card.querySelector('.cs');
    if(ct && k.ct != null) ct.innerHTML = k.ct;
    if(cs && k.cs != null) cs.innerHTML = k.cs;
    card.$egTitles = null;
  }
  function ttSync(chart){
    var card = ttCard(chart); if(!card) return;
    var ct = card.querySelector('.ct'), cs = card.querySelector('.cs'); if(!ct && !cs) return;
    var k = card.$egTitles;
    var title = k ? k.ctText : (ct ? ttNorm(ct.textContent) : ''), sub = k ? k.csText : (cs ? ttNorm(cs.textContent) : '');
    var r = ttCompute(chart, title, sub);
    chart.$egOneAxis = r.st.oneAxis;
    if(r.t == null && r.s == null){ ttRestore(card); return; }
    if(!k){ k = card.$egTitles = { ct:ct ? ct.innerHTML : null, cs:cs ? cs.innerHTML : null, ctText:title, csText:sub }; }
    if(ct){ if(r.t != null) ct.textContent = r.t; else ct.innerHTML = k.ct; }
    if(cs){ if(r.s != null) cs.textContent = r.s; else cs.innerHTML = k.cs; }
  }
  // The title a card was written with (download file names are built from this).
  function cardTitle(card){
    var k = card && card.$egTitles; if(k && k.ctText) return k.ctText;
    var e = card && card.querySelector('.ct'); return e ? ttNorm(e.textContent) : 'chart';
  }

  // ---- formatting / data helpers ----
  // 'YYYY-MM' -> 'Oct 26'. 'YYYY-MM-DD' -> 'Oct 7, 2026' so hover titles and the CSV
  // export carry the exact date for daily/weekly series. newChart() collapses the
  // full-date form back to 'Oct 26' when the series turns out to be monthly or
  // coarser (FRED-style '-01' months, quarter-end dates), and anchorXTicks draws
  // full-date axes as 'Mon YY' at month boundaries, so the axis itself never changes.
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var FULL_RE = /^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/;
  function lab(s){ var p=String(s).split('-'); var y=+p[0], m=(+p[1]||1)-1;
    if(p.length>=3 && p[2]!=='' && !isNaN(+p[2])) return MON[m]+' '+(+p[2])+', '+y;
    return MON[m]+' '+String(y).slice(-2); }
  function labMonth(s){ var k=FULL_RE.exec(s); return k ? k[1]+' '+k[3].slice(-2) : s; }
  function labDate(s){ var k=FULL_RE.exec(s); return k ? new Date(+k[3], MON.indexOf(k[1]), +k[2]) : null; }
  // If every label is a full date but consecutive points are >= 27 days apart, the
  // series is monthly/quarterly/annual: show 'Mon YY' as before.
  function collapseMonthly(labels){
    if(!Array.isArray(labels) || labels.length < 2) return labels;
    var i, prev=null, minGap=Infinity;
    for(i=0;i<labels.length;i++){ var d=labDate(labels[i]); if(!d) return labels;
      if(prev){ var g=(d-prev)/864e5; if(g<minGap) minGap=g; } prev=d; }
    if(minGap < 27) return labels;
    return labels.map(labMonth);
  }
  function tail(a,n){ return n>=a.length ? a.slice() : a.slice(-n); }
  function pd(s){ return new Date(s.length===7 ? s+'-01' : s); }   // parse 'YYYY-MM' or 'YYYY-MM-DD'
  // date-window filter (for weekly/daily/quarterly series where point-count tailing is wrong)
  function rangeByDate(series, range){
    if(!series || !series.length) return [];
    var m = months(range); if(m >= 1e9) return series.slice();
    var cutoff = pd(series[series.length-1][0]); cutoff.setMonth(cutoff.getMonth() - m);
    return series.filter(function(r){ return pd(r[0]) >= cutoff; });
  }
  function val(a){ return a.map(function(p){return p[1];}); }
  function months(r){ return ({'6m':6,'12m':12,'5y':60,'10y':120,'20y':240,'max':1e9})[r] || 12; }
  function rebase(a){ var b=a[0][1]; return a.map(function(p){return p[1]/b*100;}); }

  // ---- chart registry (kept stable across re-renders) ----
  var charts = [];
  function reset(){ charts.forEach(function(c){ ttRestore(ttCard(c)); c.destroy(); }); charts.length = 0; }
  function newChart(id, cfg, meta){
    var el = document.getElementById(id); if(!el) return null;
    if(cfg && cfg.data && cfg.data.labels) cfg.data.labels = collapseMonthly(cfg.data.labels);
    var c = new Chart(el, cfg);
    if(meta){ c.$pct = meta.pct; c.$y1 = meta.y1; }
    charts.push(c); return c;
  }

  // ---- shared chart option builders ----
  var grid = { color:T.grid, drawTicks:false };
  // Add one space between each legend's color circle and its label (less crowded).
  var exOneAxis = false;   // set while an export chart is being built (see composeExportCanvas)
  function gapLabels(chart){
    var gen = Chart.defaults.plugins.legend.labels && Chart.defaults.plugins.legend.labels.generateLabels;
    var items = (typeof gen === 'function') ? gen(chart) : chart.data.datasets.map(function(ds, i){
      return { text:ds.label, fillStyle:ds.borderColor || ds.backgroundColor, strokeStyle:ds.borderColor,
        lineWidth:ds.borderWidth || 0, hidden:chart.getDatasetMeta(i).hidden, datasetIndex:i, pointStyle:'circle' };
    });
    // datasets flagged egNoLegend (band edges, a range's second bound) stay off the
    // legend, on screen and in the exports, which build their legend from this too
    items = items.filter(function(it){ var ds = chart.data.datasets[it.datasetIndex]; return !(ds && ds.egNoLegend); });
    // with one y axis left on a two-axis chart, "(left)" / "(right)" in a label no longer means anything
    if(chart.$egOneAxis || exOneAxis) items.forEach(function(it){ if(it.text != null) it.text = stripAxisWords(it.text); });
    items.forEach(function(it){ if(it.text != null && String(it.text).charAt(0) !== ' ') it.text = ' ' + it.text; });
    return items;
  }
  function baseScales(pct){
    return {
      // autoSkip/maxTicksLimit are a fallback only: anchorXTicks() turns them off
      // at build time and thins the labels backwards from the latest point instead.
      x:{ grid:{display:false}, ticks:{ maxRotation:0, autoSkip:true, maxTicksLimit:8, font:{size:11} } },
      y:{ grid:grid, border:{display:false}, ticks:{ font:{size:11}, callback:function(v){return pct?fmtPctAxis(v):v;} } }
    };
  }
  function baseOpts(pct){
    return {
      responsive:true, maintainAspectRatio:false, interaction:{mode:'index', intersect:false},
      plugins:{
        legend:{ position:'bottom', labels:{ usePointStyle:true, pointStyle:'circle', boxWidth:7, padding:16, font:{size:12, weight:'600'}, generateLabels:gapLabels } },
        tooltip:{ backgroundColor:T.tooltipBg, titleColor:T.tooltipText, bodyColor:T.tooltipText, padding:11, cornerRadius:9,
          titleFont:{size:12}, bodyFont:{size:12.5}, boxPadding:4, usePointStyle:true,
          callbacks:{ label:function(c){ return ' '+c.dataset.label+': '+(c.parsed.y==null?'—':c.parsed.y.toFixed(2)+(pct?'%':'')); } } }
      },
      scales: baseScales(pct)
    };
  }
  function line(d, color, o){
    return Object.assign({ type:'line', label:'', data:d, borderColor:color, backgroundColor:color,
      borderWidth:2.2, pointRadius:0, pointHoverRadius:4, tension:.25, fill:false }, o||{});
  }

  // ---- value formatters + non-% / dual-axis option builders ----
  // Percent axis tick: round away binary float error (0.4000000000000001 -> 0.4)
  // while keeping up to 3 decimals (more than any Chart.js auto-tick step needs).
  function fmtPctAxis(v){ return (Math.round(v*1000)/1000)+'%'; }
  function fmtBig(v){ if(v==null) return 'n/a'; var a=Math.abs(v); if(a>=1e6) return (v/1e6).toFixed(2)+'M'; if(a>=1e3) return Math.round(v/1e3)+'k'; return ''+v; }
  function fmtUsd(v){ return v==null?'n/a':'$'+fmtBig(v); }
  function fmtPct1(v){ return v==null?'n/a':v.toFixed(1)+'%'; }
  function fmtPct1s(v){ return v==null?'n/a':(v>=0?'+':'')+v.toFixed(1)+'%'; }
  function fmtPct2(v){ return v==null?'n/a':v.toFixed(2)+'%'; }
  function fmtIdx(v){ return v==null?'n/a':v.toFixed(1); }
  function fmtMonths(v){ return v==null?'n/a':v.toFixed(1)+' mo'; }
  function fmtMillions(v){ return v==null?'n/a':(v/1000).toFixed(1)+'M'; }   // input in thousands -> millions
  function fmtUnitsK(v){ return v==null?'n/a':fmtBig(v*1000); }               // input in thousands -> auto k/M
  function fmtRatio(v){ return v==null?'n/a':v.toFixed(2); }
  function tipLabel(fmt){ return function(c){ return ' '+c.dataset.label+': '+(c.parsed.y==null?'n/a':fmt(c.parsed.y)); }; }
  // single non-% y axis with a custom formatter
  function singleOpts(yFmt){
    var o = baseOpts(false);
    o.scales.y.ticks.callback = function(v){ return yFmt(v); };
    o.plugins.tooltip.callbacks.label = tipLabel(yFmt);
    return o;
  }
  // dual y axes (left=y, right=y1) each with its own formatter + title
  function dualOpts(yFmt, yTitle, y1Fmt, y1Title){
    var o = baseOpts(false);
    o.scales = Object.assign(baseScales(false), {
      y:  { position:'left',  grid:grid, border:{display:false},
            ticks:{ font:{size:11}, callback:function(v){ return yFmt(v); } },
            title:{ display:true, text:yTitle, font:{size:10} } },
      y1: { position:'right', grid:{display:false}, border:{display:false},
            ticks:{ font:{size:11}, callback:function(v){ return y1Fmt(v); } },
            title:{ display:true, text:y1Title, font:{size:10} } }
    });
    o.plugins.tooltip.callbacks.label = function(c){
      var f = (c.dataset.yAxisID === 'y1') ? y1Fmt : yFmt;
      return ' '+c.dataset.label+': '+(c.parsed.y==null?'n/a':f(c.parsed.y));
    };
    return o;
  }

  // ---- KPI cards ----
  // def: { key, label, unit='%', decimals=2, deltaUnit='pp', deltaDecimals=2,
  //        scale=1, signed=false, goodDir='down' (lower is better), cap }
  function renderKpis(containerId, defs, kpis){
    var el = document.getElementById(containerId); if(!el) return;
    el.innerHTML = defs.map(function(d){
      var o = kpis && kpis[d.key]; if(!o) return '';
      var rawV = o.value;
      var rawD = o[d.deltaKey || 'delta']; if(rawD == null) rawD = 0;   // deltaKey lets pages pick e.g. 'mom'
      var flat = Math.abs(rawD) < 1e-9;
      var good = !flat && ((rawD > 0 && d.goodDir === 'up') || (rawD < 0 && d.goodDir !== 'up'));
      var cls = (flat || d.neutral) ? 'flat' : (good ? 'down' : 'up');  // down=green, up=red
      var arr = flat ? '' : (rawD > 0 ? '▲' : '▼');
      var vstr, unit, dstr;
      if (d.valueFmt) {                                                 // custom formatter (e.g. k/M auto)
        vstr = (d.signed && rawV > 0 ? '+' : '') + d.valueFmt(rawV);
        unit = '';
        dstr = (d.deltaFmt || d.valueFmt)(Math.abs(rawD));
      } else {
        var scale = d.scale==null ? 1 : d.scale;
        var dec   = d.decimals==null ? 2 : d.decimals;
        var ddec  = d.deltaDecimals==null ? 2 : d.deltaDecimals;
        var v = rawV*scale, dv = rawD*scale;
        vstr = (d.prefix||'') + (d.signed && v > 0 ? '+' : '') + v.toFixed(dec);
        unit = d.unit==null ? '%' : d.unit;
        dstr = Math.abs(dv).toFixed(ddec) + ' ' + (d.deltaUnit==null ? 'pp' : d.deltaUnit);
      }
      var cap = d.cap || 'vs. prior month';
      if (d.noDelta) cap = o.label ? ('as of ' + o.label) : (d.cap || '');
      else if (d.capKey && o[d.capKey] != null) { var yv = o[d.capKey]; cap = (yv>=0?'+':'') + yv.toFixed(1) + '% y/y'; }
      var ddHtml = d.noDelta ? '' : ('<div class="dd '+cls+'"><span class="arr">'+arr+'</span>'+dstr+'</div>');
      return '<div class="kpi"><div class="l">'+d.label+'</div>'+
        '<div class="v">'+vstr+(unit?'<span class="u">'+unit+'</span>':'')+'</div>'+
        ddHtml +
        '<div class="cap">'+cap+'</div></div>';
    }).join('');
  }

  // ---- downloads: 1100x500 branded PNG + CSV ----
  var EXF = '"Source Sans Pro", sans-serif';
  function slug(s){ return String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }
  function saveBlob(name, blob){
    var a=document.createElement('a'); a.download=name; a.href=URL.createObjectURL(blob);
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(a.href);},1500);
  }
  function chartInCard(card){ for(var i=0;i<charts.length;i++){ if(card.contains(charts[i].canvas)) return charts[i]; } return null; }
  // Two export themes. Dark = on-site navy look. Light = white background for
  // email/print; remaps the dark series colors to darker GT tones that read on white.
  var LIGHT_MAP = {
    '#B3A369':'#857437',  // Tech Gold  -> Tech Dark Gold
    '#FFCD00':'#C8901A',  // RAT Cap    -> amber
    '#64CCC9':'#008C95',  // Electric   -> Olympic Teal
    '#A4D233':'#5F8A3A',  // Canopy Lime-> darker green
    '#E04F39':'#C5402B',  // New Horizon-> deeper orange-red
    '#3A5DAE':'#33509A',  // Bold Blue  -> slightly deeper
    '#5F249F':'#5F249F',  // Impact Purple (ok on white)
    '#008C95':'#006D74',  // Olympic Teal -> deeper
    '#6B8FE3':'#33509A',  // bright Bold Blue (dark-bg variant) -> deep Bold Blue
    '#A77BDB':'#5F249F'   // bright Impact Purple (dark-bg variant) -> Impact Purple
  };
  var EXPORT_DARK  = { bg:T.exBg, ink:T.exTitle, muted:T.exMuted, brand:T.exBrand, axis:T.exAxis, grid:T.exGrid, map:null, barFill:null, suffix:'' };
  var EXPORT_LIGHT = { bg:'#ffffff', ink:'#10233a', muted:'#5d6f82', brand:'#857437', axis:'#10233a', grid:'rgba(16,32,52,.12)', map:LIGHT_MAP, barFill:'rgba(84,88,90,.32)', suffix:'-light' };

  function exportData(ch, sc, theme){
    var map = theme && theme.map;
    function remap(c){
      if(Array.isArray(c)) return c.map(remap);
      if(typeof c !== 'string') return c;
      var up = c.toUpperCase();
      if(map && map[up]) return map[up];
      if(theme && theme.barFill && c.indexOf('255,255,255') > -1) return theme.barFill;  // translucent white bars -> gray on light
      return c;
    }
    var datasets = [];
    ch.data.datasets.forEach(function(d, i){
      // Respect legend-deselected series: skip datasets the user has hidden on screen.
      if (typeof ch.isDatasetVisible === 'function' && !ch.isDatasetVisible(i)) return;
      var nd = Object.assign({}, d); nd.pointRadius=0; nd.pointHoverRadius=0;
      if((nd.type||ch.config.type)==='line'){
        nd.borderWidth=(d.borderWidth!=null?d.borderWidth:2.2)*sc*1.18;
        if(d.borderDash) nd.borderDash=d.borderDash.map(function(v){return v*sc;});
        // Preserve explicit area fills (valuation bands, 5-yr ranges, SPR area,
        // stacked mixes: fill:'origin' / '+1' / {value:N}); only datasets with
        // no fill config stay unfilled, as before.
        nd.fill = (d.fill === undefined) ? false : d.fill;
      }
      if(map || (theme && theme.barFill)){ nd.borderColor = remap(d.borderColor); nd.backgroundColor = remap(d.backgroundColor); }
      datasets.push(nd);
    });
    return { labels: ch.data.labels, datasets: datasets };
  }
  // Rebuild the source chart's scales at export scale: reuse its tick callbacks,
  // titles and axis positions (so % / counts / dual-axis all render correctly),
  // only overriding fonts/colors to the export style (theme-driven).
  function exScales(src, sc, axis, grid){
    var tick = { color:axis, font:{size:19*sc, weight:'700'} };
    var out = {};
    Object.keys(src || {}).forEach(function(k){
      var s = src[k] || {}; var isX = (k === 'x');
      var ns = {
        position: s.position,
        grid: isX ? {display:false} : ((s.grid && s.grid.display === false) ? {display:false} : {color:grid, drawTicks:false}),
        border: {display:false, color:grid},
        ticks: Object.assign({}, s.ticks, tick)
      };
      if(isX){ ns.ticks.maxRotation = 0; ns.ticks.autoSkip = true; ns.ticks.maxTicksLimit = 9; }
      if(s.min != null) ns.min = s.min;        // preserve fixed axis bounds (e.g. 3:1 locked axes)
      if(s.max != null) ns.max = s.max;
      if(s.stacked != null) ns.stacked = s.stacked;   // preserve stacking (generation mix)
      if(s.stacked != null) ns.stacked = s.stacked;   // keep stacked bars stacked in exports
      if(s.title && s.title.text){ ns.title = {display:true, text:s.title.text, color:axis, font:{size:15*sc, weight:'700'}}; }
      out[k] = ns;
    });
    if(!out.x){ out.x = { grid:{display:false}, ticks:Object.assign({maxRotation:0, autoSkip:true, maxTicksLimit:9}, tick) }; }
    return out;
  }
  function isCircular(type){ return type === 'doughnut' || type === 'pie' || type === 'polarArea'; }
  // Circular charts (doughnut/pie) legend: keep the source chart's per-slice
  // legend (which reads data.labels), only restyling color/size for export.
  function circularLegend(srcOptions, sc, theme){
    var srcLeg = (srcOptions && srcOptions.plugins && srcOptions.plugins.legend) || {};
    return { display: srcLeg.display !== false, position: srcLeg.position || 'right',
      labels:{ color:theme.axis, boxWidth:13*sc, padding:9*sc, usePointStyle:true, pointStyle:'circle', font:{size:14*sc, weight:'700'} } };
  }
  function exOpts(srcOptions, sc, theme, type){
    var circ = isCircular(type);
    // Charts with many series (e.g. retail contribution by sector) opt into a single-column
    // legend on the right via legend.exportPosition / legend.position = 'right'; the bottom
    // legend at export size would otherwise crush the plot to a strip.
    var srcLeg = (srcOptions && srcOptions.plugins && srcOptions.plugins.legend) || {};
    var legRight = !circ && (srcLeg.exportPosition === 'right' || srcLeg.position === 'right');
    var o = {
      responsive:false, animation:false, devicePixelRatio:1, maintainAspectRatio:false,
      layout:{padding:{top:6*sc, right:12*sc, bottom:2*sc, left:2*sc}},
      plugins:{ legend: circ ? circularLegend(srcOptions, sc, theme)
                              : legRight
                                ? {position:'right', align:'center', maxWidth:330*sc, labels:{color:theme.axis, usePointStyle:true, pointStyle:'circle', boxWidth:10*sc, padding:9*sc, font:{size:14*sc, weight:'700'}, generateLabels:gapLabels}}
                                : {position:'bottom', labels:{color:theme.axis, usePointStyle:true, pointStyle:'circle', boxWidth:12*sc, padding:16*sc, font:{size:18*sc, weight:'700'}, generateLabels:gapLabels}},
                tooltip:{enabled:false} },
      scales: circ ? {} : exScales(srcOptions && srcOptions.scales, sc, theme.axis, theme.grid)
    };
    if(circ && srcOptions && srcOptions.cutout != null) o.cutout = srcOptions.cutout;
    // horizontal bar charts (county sector charts): keep orientation in exports
    if(srcOptions && srcOptions.indexAxis) o.indexAxis = srcOptions.indexAxis;
    var sp = srcOptions && srcOptions.plugins;   // preserve event lines / shading in exports
    if(sp && sp.verticalEventLines){
      // Scale the event lines (and hint the caption size) to export scale, the
      // same way tick/legend fonts are scaled — otherwise a 1.6px line and an
      // 11px caption vanish on the 2200x1000 export. energyEventLabels (and any
      // other caption plugin) reads exportFontPx when present.
      var vel = sp.verticalEventLines;
      o.plugins.verticalEventLines = {
        events: (vel.events||[]).map(function(e){
          return Object.assign({}, e, { lineWidth:(e.lineWidth||1.25)*sc });
        }),
        origDates: vel.origDates,
        exportFontPx: 15*sc
      };
    }
    if(sp && sp.politicalShading)  o.plugins.politicalShading  = sp.politicalShading;
    return o;
  }
  // Compose the branded export canvas (title bar, plot, source line + wordmark).
  // Shared by the click-to-download exports AND the PowerTools pipeline
  // (PowerPoint add-in + /refresh/), which need the pixels rather than a file.
  function composeExportCanvas(card, ch, theme){
    var sc=2, W=1100*sc, H=500*sc;
    var padL=44*sc, padR=44*sc, headerH=96*sc, footerH=48*sc;
    var q=function(s){ var e=card.querySelector(s); return e?e.textContent.replace(/\s+/g,' ').trim():''; };
    var title=q('.ct'), sub=q('.cs'), src=q('.src');
    var out=document.createElement('canvas'); out.width=W; out.height=H;
    var x=out.getContext('2d');
    // Source line: word-wrap onto up to SRC_MAX_LINES lines (all kept clear of the
    // wordmark) so a long footnote is shown in full; the footer grows to fit and the
    // plot gives up the extra rows. Only a footnote longer than that gets ellipsized.
    var SRC_MAX_LINES=2, srcLH=16*sc, srcFont=(12*sc)+'px '+EXF;
    x.font='700 '+(13*sc)+'px '+EXF; var brandW = x.measureText('economicsguru.com').width;
    x.font=srcFont;
    var srcMax = W - padL - padR - brandW - 24*sc, srcLines=[];
    if(src){
      var words=src.split(' '), cur='';
      for(var wi=0; wi<words.length; wi++){
        var tryS = cur ? cur+' '+words[wi] : words[wi];
        if(x.measureText(tryS).width <= srcMax || !cur){ cur=tryS; }
        else { srcLines.push(cur); cur=words[wi]; }
      }
      if(cur) srcLines.push(cur);
      if(srcLines.length > SRC_MAX_LINES){
        var last = srcLines.slice(SRC_MAX_LINES-1).join(' ');
        while (last.length > 1 && x.measureText(last + '…').width > srcMax) last = last.slice(0, -1);
        srcLines = srcLines.slice(0, SRC_MAX_LINES-1).concat([last.replace(/[\s.,;—-]+$/, '') + '…']);
      }
    }
    footerH += Math.max(0, srcLines.length-1)*srcLH;
    if(!theme.clear){ x.fillStyle=theme.bg; x.fillRect(0,0,W,H); }   // clear = transparent background (PowerTools)
    x.fillStyle=theme.brand; x.fillRect(padL, 22*sc, 40*sc, 4*sc);
    x.textAlign='left'; x.textBaseline='alphabetic';
    x.fillStyle=theme.ink; x.font='700 '+(26*sc)+'px "Source Serif 4", Georgia, serif';
    x.fillText(title, padL, 57*sc);
    if(sub){ x.fillStyle=theme.muted; x.font='italic '+(17*sc)+'px '+EXF; x.fillText(sub, padL, 81*sc); }
    var pw=W-padL-padR, ph=H-headerH-footerH;
    var pc=document.createElement('canvas'); pc.width=pw; pc.height=ph;
    exOneAxis = !!ch.$egOneAxis;     // export legend drops "(left)" / "(right)" the same way the page does
    var ec;
    try{ ec=new Chart(pc, { type:ch.config.type, data:exportData(ch,sc,theme), options:exOpts(ch.config.options, sc, theme, ch.config.type) }); }
    finally{ exOneAxis = false; }
    if(ec.draw) ec.draw();
    x.drawImage(pc, padL, headerH);
    ec.destroy();
    var fy=H-19*sc;
    x.textAlign='right'; x.fillStyle=theme.brand; x.font='700 '+(13*sc)+'px '+EXF;
    x.fillText('economicsguru.com', W-padR, fy);
    // source line(s), bottom-aligned with the wordmark, stacked upward
    x.textAlign='left'; x.fillStyle=theme.muted; x.font=srcFont;
    for(var li=0; li<srcLines.length; li++){
      x.fillText(srcLines[li], padL, fy - (srcLines.length-1-li)*srcLH);
    }
    return out;
  }
  function exportImg(card, ch, theme){
    var title=cardTitle(card);   // file name keeps the card's original title, whatever the legend shows
    composeExportCanvas(card, ch, theme).toBlob(function(b){ saveBlob(slug(title)+theme.suffix+'.png', b); }, 'image/png');
  }
  function exportPng(card, ch){ exportImg(card, ch, EXPORT_DARK); }
  function exportPngLight(card, ch){ exportImg(card, ch, EXPORT_LIGHT); }
  // PowerTools hook: return the branded export as a PNG data URL (no download).
  // themeName: 'light' | 'dark'. Finds the page's single chart card (embed pages).
  function exportPngDataUrl(themeName){
    var theme = (themeName === 'light') ? EXPORT_LIGHT : EXPORT_DARK;
    // PowerTools: dark charts export with a TRANSPARENT background so they float on any
    // dark slide (gradient included). Add &bg=solid to the embed URL to force the navy fill.
    // Site PNG downloads (exportPng / exportPngLight) are unaffected.
    if(themeName !== 'light' && !/[?&]bg=solid(&|$)/.test(location.search)) theme = Object.assign({}, EXPORT_DARK, { clear:true });
    var card = document.querySelector('.card,.hero-card');
    var ch = card && chartInCard(card);
    if(!ch) return null;
    var out = composeExportCanvas(card, ch, theme);
    return { dataUrl: out.toDataURL('image/png'), width: out.width, height: out.height };
  }
  function exportCsv(card, ch){
    var title=cardTitle(card);
    var L=ch.data.labels, ds=ch.data.datasets;
    var rows=[['Date'].concat(ds.map(function(d){return d.label;}))];
    // Floating bars ([start,end], e.g. the jobs waterfall) export as the step size.
    L.forEach(function(lb,i){ rows.push([lb].concat(ds.map(function(d){var v=d.data[i];return v==null?'':(Array.isArray(v)?v[1]-v[0]:v);}))); });
    var csv=rows.map(function(r){return r.map(function(c){return '"'+String(c).replace(/"/g,'""')+'"';}).join(',');}).join('\n');
    saveBlob(slug(title)+'.csv', new Blob([csv],{type:'text/csv'}));
  }
  function wireDownloads(){
    // Inject a light/email PNG link next to each chart's dark PNG link (site-wide, no markup edits).
    document.querySelectorAll('.dls').forEach(function(dls){
      var png = dls.querySelector('a[data-act="png"]');
      if(png && !dls.querySelector('a[data-act="png-light"]')){
        var a=document.createElement('a'); a.className='dl ex'; a.href='#';
        a.setAttribute('data-act','png-light'); a.textContent='↓ PNG (light)';
        png.parentNode.insertBefore(a, png.nextSibling);
      }
    });
    document.querySelectorAll('a.ex').forEach(function(a){
      if(a._wired) return; a._wired=true;
      a.addEventListener('click', function(e){
        e.preventDefault();
        var card=a.closest('.card,.hero-card'); var ch=chartInCard(card); if(!ch) return;
        var act=a.dataset.act;
        if(act==='png') exportPng(card, ch);
        else if(act==='png-light') exportPngLight(card, ch);
        else exportCsv(card, ch);
      });
    });
  }

  // ---- range toggle + boot ----
  function currentRange(){ var b=document.querySelector('#range button.active'); return b?b.dataset.r:'12m'; }
  function wireRange(draw){
    document.querySelectorAll('#range button').forEach(function(b){
      b.addEventListener('click', function(){
        document.querySelectorAll('#range button').forEach(function(x){x.classList.remove('active');});
        b.classList.add('active'); draw(b.dataset.r);
      });
    });
  }
  function showError(){
    var m=document.querySelector('main'); if(m) m.insertAdjacentHTML('afterbegin',
      '<div class="notice"><strong>Could not load data.</strong> Try refreshing in a moment.</div>');
  }
  function boot(dataUrl, pageKey){
    fetch(dataUrl, {cache:'no-cache'}).then(function(r){return r.json();}).then(function(data){
      var el=document.getElementById('latest'); if(el && data.latest_label) el.textContent=data.latest_label;
      if(data.notice){ var n=document.getElementById('notice'); if(n){ n.style.display=''; var t=document.getElementById('notice-text'); if(t) t.textContent=data.notice; } }
      var draw = window.EG_PAGES[pageKey](data, EG);
      draw(currentRange());
      wireRange(draw); wireDownloads();
    }).catch(function(err){ console.error(err); showError(); });
  }

  var EG = { T:T, lab:lab, tail:tail, rangeByDate:rangeByDate, val:val, months:months, rebase:rebase,
    reset:reset, newChart:newChart, baseOpts:baseOpts, baseScales:baseScales, grid:grid, line:line,
    fmtBig:fmtBig, fmtUsd:fmtUsd, fmtPctAxis:fmtPctAxis, fmtPct1:fmtPct1, fmtPct1s:fmtPct1s, fmtPct2:fmtPct2, fmtIdx:fmtIdx, fmtMonths:fmtMonths, fmtMillions:fmtMillions, fmtUnitsK:fmtUnitsK, fmtRatio:fmtRatio,
    singleOpts:singleOpts, dualOpts:dualOpts,
    renderKpis:renderKpis, boot:boot, exportPngDataUrl:exportPngDataUrl,
    titlesFor:ttCompute };
  return EG;
})();
