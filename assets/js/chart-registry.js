/* economicsguru.com — chart-registry.js
 * SINGLE SOURCE OF TRUTH for the deck pipeline.
 *
 * Both the chart embed pages (/<group>/<…>/embed/) and the deck control
 * panel (/deck/) read this file. To make a chart available to the deck +
 * control panel, add ONE entry here — the panel picks it up automatically
 * on next load, and the matching embed page can render it.
 *
 * Each chart entry:
 *   key       URL ?chart= value (stable id)
 *   canvas    the <canvas> id the page module renders into (must match the
 *             group module in assets/js/pages/<module>)
 *   title     headline shown on the chart + baked into the PNG export (.ct)
 *   subtitle  italic line under the title (.cs)
 *   source    source/footnote line (.src)
 *   series    user-selectable datasets, IN DATASET ORDER (index = position).
 *             Trailing reference datasets (0% lines) are NOT listed and stay on.
 *               key    -> matches the ?series= token
 *               label  -> human label shown in the control panel checkbox
 */
window.EG_CHART_REGISTRY = {
  groups: [
    {
      topic: 'manufacturing',
      label: 'Manufacturing',
      embed: '/industry/manufacturing/embed/',     // embed page base URL
      data:  '/data/industry_manufacturing.json',  // (informational)
      module:'manufacturing',                       // EG_PAGES key
      charts: [
        {
          key:'ip', canvas:'cIndMfgIpMom',
          title:'U.S. Industrial Production — Monthly',
          subtitle:'Index 2017=100, SA — MoM % bars + Total YoY % line',
          source:'Source: Federal Reserve G.17 — industrial production, total / manufacturing / mfg ex. motor vehicles.',
          series:[
            {key:'ip_total_mom',     label:'Total index (MoM %)'},
            {key:'ip_mfg_mom',       label:'Manufacturing only (MoM %)'},
            {key:'ip_mfg_ex_mv_mom', label:'Mfg ex. motor vehicles (MoM %)'},
            {key:'ip_total_yoy',     label:'Total index YoY %'}
          ]
        },
        {
          key:'ip-long', canvas:'cIndMfgIpLong',
          title:'Industrial Production — Long Run',
          subtitle:'YoY % line (left); MoM % bars (right)',
          source:'Source: Federal Reserve G.17 — total industrial production index.',
          series:[
            {key:'ip_total_yoy', label:'Total index YoY % (left)'},
            {key:'ip_total_mom', label:'Total index MoM % (right)'}
          ]
        },
        {
          key:'ip-index', canvas:'cIndMfgIpIndex',
          title:'Industrial Production — Index Level',
          subtitle:'Index 2017=100, SA — total industrial production and manufacturing',
          source:'Source: Federal Reserve G.17 — INDPRO (total) and IPMAN (manufacturing, NAICS).',
          series:[
            {key:'ip_index_total', label:'Total industrial production'},
            {key:'ip_index_mfg', label:'Manufacturing'}
          ]
        },
        {
          key:'cap-util', canvas:'cIndMfgCapUtil',
          title:'Capacity Utilization',
          subtitle:'Percent of potential output in use, SA — lower = more slack',
          source:'Source: Federal Reserve G.17 — TCU (total) and MCUMFN (manufacturing).',
          series:[
            {key:'cap_util_total', label:'Total index'},
            {key:'cap_util_mfg',   label:'Manufacturing'}
          ]
        },
        {
          key:'factory-orders', canvas:'cIndMfgFactoryOrders',
          title:'U.S. Factory Orders — Monthly % Change',
          subtitle:"Manufacturers' new orders, SA — total / core / durable / core durable / nondurable / core capex",
          source:'Source: U.S. Census Bureau M3 via FRED.',
          series:[
            {key:'fo_total',        label:'Total manufacturing'},
            {key:'fo_core',         label:'Mfg ex. transportation (core)'},
            {key:'fo_durable',      label:'Durable goods'},
            {key:'fo_core_durable', label:'Core durable goods'},
            {key:'fo_nondurable',   label:'Nondurable goods'},
            {key:'fo_core_capex',   label:'Core capex'}
          ]
        },
        {
          key:'core-capex-levels', canvas:'cIndMfgCoreCapexLevels',
          title:'Core Capital Goods — Shipments vs. New Orders',
          subtitle:'Nondefense capital goods excluding aircraft, value of shipments and new orders, $ billions, SA — data since 1992; gray bands = NBER recessions',
          source:'Source: U.S. Census Bureau M3 via FRED — ANXAVS (shipments), NEWORDER (new orders). Orders lead shipments by roughly 1–3 months.',
          series:[
            {key:'cc_shipments', label:'Shipments'},
            {key:'cc_new_orders', label:'New orders'}
          ]
        },
        {
          key:'advance-durable', canvas:'cIndMfgAdvanceDurable',
          title:'Advance Durable Goods — New Orders',
          subtitle:'Census M3 advance report, SA, MoM % — Defense on right axis at a fixed 3:1 scale',
          source:'Source: U.S. Census Bureau, Advance Report on Durable Goods (M3). DGORDER / ADXTNO / ADXDNO / NEWORDER / ANXAVS, Defense (ADEFNO) on a 3:1 right axis.',
          series:[
            {key:'ad_total',          label:'Total'},
            {key:'ad_ex_transportation', label:'Ex. transportation (core)'},
            {key:'ad_ex_defense',     label:'Ex. defense'},
            {key:'ad_nondef_ex_air',  label:'Nondef. capital goods ex. aircraft'},
            {key:'ad_core_shipments', label:'Core capital goods — shipments'},
            {key:'ad_defense',        label:'Defense (right, 3:1)'}
          ]
        },
        {
          key:'shipments', canvas:'cIndMfgShipments',
          title:'Value of Shipments — Capital Goods',
          subtitle:"Manufacturers' value of shipments, SA, MoM % — nondef. ex aircraft = \"core capex\"",
          source:'Source: U.S. Census Bureau M3 via FRED.',
          series:[
            {key:'sh_total',      label:'Total capital goods'},
            {key:'sh_nondef',     label:'Nondefense capital goods'},
            {key:'sh_core_capex', label:'Core capex (nondef. ex aircraft)'}
          ]
        },
        {
          key:'electricity', canvas:'cIndMfgElectricity',
          title:'Total Electricity Net Generation',
          subtitle:'Electric power sector; 12-month moving average; CPI electricity index (right)',
          source:'Sources: EIA Monthly Energy Review (net generation); BLS CPI — electricity.',
          series:[
            {key:'net_generation_12mma', label:'Net generation (M kWh, 12-mo MA)'},
            {key:'cpi_electricity',      label:'CPI: electricity (right)'}
          ]
        }
      ]
    },
    {
      topic: 'industry-surveys',
      label: 'Business Surveys',
      embed: '/industry/surveys/embed/',
      data:  '/data/industry_surveys.json',
      module:'surveys',
      charts: [
        {
          key:'svy-ism-mfg', canvas:'cIndSurveysIsmMfg',
          title:'ISM Manufacturing Index',
          subtitle:'Diffusion index, SA; 50 = expansion / contraction threshold + sub-indices',
          source:'Source: Institute for Supply Management — Manufacturing Report on Business.',
          series:[
            {key:'total',      label:'ISM Manufacturing PMI'},
            {key:'employment', label:'Employment'},
            {key:'new_orders', label:'New orders'},
            {key:'backlog',    label:'Backlog of orders'},
            {key:'prices_paid',label:'Commodity prices paid'}
          ]
        },
        {
          key:'svy-ism-mfg-components', canvas:'cIndSurveysIsmMfgComponents',
          title:'ISM Manufacturing — Major Components',
          subtitle:'Bars represent distance from 50; SA — total / employment / new orders / backlog / prices',
          source:'Source: Institute for Supply Management — Manufacturing Report on Business.',
          series:[
            {key:'total',      label:'Total index'},
            {key:'employment', label:'Employment'},
            {key:'new_orders', label:'New orders'},
            {key:'backlog',    label:'Backlog of orders'},
            {key:'prices_paid',label:'Commodity prices paid'}
          ]
        },
        {
          key:'svy-ism-mfg-detail', canvas:'cIndSurveysIsmMfgDetail',
          title:'ISM Manufacturing — Production & Supply Chain',
          subtitle:'Production and supplier deliveries (SA) with new export orders and imports (NSA), vs. the 50 threshold',
          source:'Source: Institute for Supply Management — Manufacturing Report on Business.',
          series:[
            {key:'production',          label:'Production (SA)'},
            {key:'supplier_deliveries', label:'Supplier deliveries (SA)'},
            {key:'export_orders',       label:'New export orders (NSA)'},
            {key:'imports',             label:'Imports (NSA)'}
          ]
        },
        {
          key:'svy-ism-svc', canvas:'cIndSurveysIsmSvc',
          title:'ISM Services Index',
          subtitle:'Diffusion index, SA — composite + employment / new orders / prices',
          source:'Source: Institute for Supply Management — Services Report on Business.',
          series:[
            {key:'composite',  label:'Composite index'},
            {key:'employment', label:'Services employment'},
            {key:'new_orders', label:'New orders'},
            {key:'prices',     label:'Prices'}
          ]
        },
        {
          key:'svy-ism-svc-detail', canvas:'cIndSurveysIsmSvcDetail',
          title:'ISM Services — Orders, Deliveries & Backlog',
          subtitle:'Business activity (SA) with supplier deliveries, backlog and trade orders (NSA), vs. the 50 threshold',
          source:'Source: Institute for Supply Management — Services Report on Business.',
          series:[
            {key:'business_activity',   label:'Business activity (SA)'},
            {key:'supplier_deliveries', label:'Supplier deliveries (NSA)'},
            {key:'backlog',             label:'Backlog of orders (NSA)'},
            {key:'export_orders',       label:'New export orders (NSA)'},
            {key:'imports',             label:'Imports (NSA)'}
          ]
        },
        {
          key:'svy-ism-svc-inventories', canvas:'cIndSurveysIsmSvcInventories',
          title:'ISM Services — Inventories vs. Inventory Sentiment',
          subtitle:'Sentiment above 50 = respondents judge their inventories too high; NSA',
          source:'Source: Institute for Supply Management — Services Report on Business.',
          series:[
            {key:'inventories',         label:'Inventories (NSA)'},
            {key:'inventory_sentiment', label:'Inventory sentiment (NSA)'}
          ]
        },
        {
          key:'svy-pmi-composite', canvas:'cIndSurveysPmiComposite',
          title:'Composite PMI — Manufacturing vs. Services',
          subtitle:'ISM Manufacturing total + ISM Services composite, with the 50 threshold',
          source:'Source: Institute for Supply Management — Manufacturing & Services Reports on Business.',
          series:[
            {key:'mfg', label:'ISM Manufacturing PMI'},
            {key:'svc', label:'ISM Services composite'}
          ]
        },
        {
          key:'svy-cass-yoy', canvas:'cIndSurveysCassYoy',
          title:'Cass Freight Shipments — Year-over-Year %',
          subtitle:'Volume index, % change vs. same month a year ago — negative = freight recession',
          source:'Source: Cass Information Systems — Cass Freight Index (shipments).',
          series:[]
        },
        {
          key:'svy-nfib-optimism', canvas:'cIndSurveysNfibOptimism',
          title:'NFIB Small Business Optimism Index',
          subtitle:'Diffusion-style index, SA; 1986 = 100; ~98 long-run average shown dashed',
          source:'Source: National Federation of Independent Business — Small Business Economic Trends (SBET).',
          series:[]
        },
        {
          key:'svy-nfib-uncertainty', canvas:'cIndSurveysNfibUncertainty',
          title:'NFIB Small Business Uncertainty Index',
          subtitle:'Net %, SA; higher = more uncertain; ~68 historical average shown dashed',
          source:'Source: National Federation of Independent Business — SBET.',
          series:[]
        },
        {
          key:'svy-nfib-problems', canvas:'cIndSurveysNfibProblems',
          title:'NFIB — Single Most Important Problem (latest survey)',
          subtitle:'Share of owners citing each issue as their top problem; NSA',
          source:'Source: National Federation of Independent Business — SBET, single most important problem.',
          series:[]
        }
      ]
    },
    {
      topic: 'inflation-cpi',
      label: 'Inflation · CPI',
      embed: '/inflation/cpi/embed/',
      data:  '/data/inflation.json',
      module:'cpi',
      charts: [
        {
          key:'hero', canvas:'cHero',
          title:'Consumer Price Index',
          subtitle:'Year-over-year (lines) & monthly (bars) — seasonally adjusted',
          source:'Source: BLS — CUUR0000SA0 (headline YoY), CUUR0000SA0L1E (core YoY), CUSR0000SA0 (headline MoM).',
          series:[
            {key:'headline_mom', label:'Headline MoM'},
            {key:'headline_yoy', label:'Headline YoY'},
            {key:'core_yoy',     label:'Core YoY'},
            {key:'target',       label:'Fed 2% target'}
          ]
        },
        {
          key:'yoy', canvas:'cYoy',
          title:'Headline · Core · Supercore',
          subtitle:'Year-over-year percent change',
          source:'Source: BLS — services less rent of shelter = "supercore".',
          series:[
            {key:'headline_yoy',  label:'Headline'},
            {key:'core_yoy',      label:'Core'},
            {key:'supercore_yoy', label:'Supercore'}
          ]
        },
        {
          key:'mom', canvas:'cMom',
          title:'Monthly Inflation',
          subtitle:'Month-over-month, seasonally adjusted',
          source:'Source: BLS — CUSR0000SA0, CUSR0000SA0L1E.',
          series:[
            {key:'headline_mom', label:'Headline'},
            {key:'core_mom',     label:'Core'}
          ]
        },
        {
          key:'components', canvas:'cComp',
          title:'CPI Components',
          subtitle:'Year-over-year percent change',
          source:'Source: BLS — food, energy, shelter, services.',
          series:[
            {key:'food_yoy',     label:'Food'},
            {key:'energy_yoy',   label:'Energy'},
            {key:'shelter_yoy',  label:'Shelter'},
            {key:'services_yoy', label:'Services'}
          ]
        },
        {
          key:'components-detail', canvas:'cComp2',
          title:'CPI Component Detail',
          subtitle:'Year-over-year percent change',
          source:'Source: BLS — SAM2, SAM1, SETE, SAS4, SAA. Medical care services and transportation services are both components of Services; motor vehicle insurance is a component of transportation services.',
          series:[
            {key:'med_services', label:'Medical care services'},
            {key:'med_commodities', label:'Medical care commodities'},
            {key:'motor_ins', label:'Motor vehicle insurance'},
            {key:'transport_svcs', label:'Transportation services'},
            {key:'apparel', label:'Apparel'}
          ]
        },
        {
          key:'energy', canvas:'cEnergy',
          title:'Energy Prices, Indexed',
          subtitle:'Start of selected range = 100',
          source:'Source: BLS — gasoline (SETB01), energy (SA0E).',
          series:[
            {key:'gas',        label:'Gasoline'},
            {key:'energy_all', label:'Energy (all)'}
          ]
        },
        {
          key:'vintage', canvas:'cVintage',
          title:'CPI: 1970s vs. Now',
          subtitle:'Year-over-year percent change, aligned on a shared elapsed-time axis',
          source:'Source: BLS — CUUR0000SA0. Teal: Jan 1971 – 1983. Gold: Aug 2018 – present, aligned to start at the Jan-1971 x position. Gray bands: NBER recessions (1973–75, 1980, 1981–82).',
          series:[
            {key:'cpi_1970s', label:'CPI (1971 – 1983)'},
            {key:'cpi_now', label:'CPI (2018 – Current)'}
          ]
        }
      ]
    },
    {
      topic: 'inflation-ppi',
      label: 'Inflation · PPI',
      embed: '/inflation/ppi/embed/',
      data:  '/data/ppi.json',
      module:'ppi',
      charts: [
        {
          key:'ppi-yoy', canvas:'cPpiYoy',
          title:'Headline vs Core PPI',
          subtitle:'Year-over-year percent change',
          source:'Source: BLS — WPUFD4 (Headline), WPUFD49104 (Core).',
          series:[
            {key:'headline', label:'Headline'},
            {key:'core',     label:'Core'}
          ]
        },
        {
          key:'ppi-mom', canvas:'cPpiMom',
          title:'Monthly PPI Change by Aggregate',
          subtitle:'Month-over-month, seasonally adjusted',
          source:'Source: BLS — WPSFD4 (Final Demand), WPSFD49104 (Core), WPSFD413 (Core Goods), WPSFD42 (Services).',
          series:[
            {key:'final_demand', label:'Final Demand'},
            {key:'core',         label:'Core'},
            {key:'core_goods',   label:'Core Goods'},
            {key:'services',     label:'Services'}
          ]
        },
        {
          key:'ppi-components', canvas:'cPpiComp',
          title:'PPI Components',
          subtitle:'Year-over-year percent change',
          source:'Source: BLS — Goods (WPUFD41), Services (WPUFD42), Foods (WPUFD411), Energy (WPUFD412).',
          series:[
            {key:'goods',    label:'Goods'},
            {key:'services', label:'Services'},
            {key:'foods',    label:'Foods'},
            {key:'energy',   label:'Energy'}
          ]
        },
        {
          key:'ppi-spotlight', canvas:'cPpiSpotlight',
          title:'Goods vs Services, Indexed',
          subtitle:'Start of selected range = 100',
          source:'Source: BLS — WPSFD41 (Goods), WPSFD42 (Services).',
          series:[
            {key:'goods',    label:'Goods'},
            {key:'services', label:'Services'}
          ]
        }
      ]
    },
    {
      topic: 'inflation-pce',
      label: 'Inflation · PCE',
      embed: '/inflation/pce/embed/',
      data:  '/data/pce.json',
      module:'pce',
      charts: [
        {
          key:'pce-yoy', canvas:'cPceYoy',
          title:'Headline vs Core PCE',
          subtitle:'Year-over-year percent change',
          source:'Source: BEA NIPA T20804 — DPCERG (Headline), DPCCRG (Core).',
          series:[
            {key:'headline', label:'Headline'},
            {key:'core',     label:'Core'}
          ]
        },
        {
          key:'pce-mom', canvas:'cPceMom',
          title:'Monthly PCE Change',
          subtitle:'Month-over-month, seasonally adjusted',
          source:'Source: BEA NIPA T20804 — DPCERG (Headline), DPCCRG (Core), supercore (services ex housing & energy).',
          series:[
            {key:'headline', label:'Headline'},
            {key:'core',     label:'Core'}
          ]
        },
        {
          key:'pce-components', canvas:'cPceComp',
          title:'PCE Components',
          subtitle:'Year-over-year: goods, services, supercore, energy',
          source:'Source: BEA NIPA T20804 — DGDSRG (Goods), DSERRG (Services), IA001260 (Supercore), DNRGRG (Energy).',
          series:[
            {key:'goods',     label:'Goods'},
            {key:'services',  label:'Services'},
            {key:'supercore', label:'Supercore'},
            {key:'energy',    label:'Energy'}
          ]
        },
        {
          key:'pce-spotlight', canvas:'cPceSpotlight',
          title:'Durables vs Nondurables vs Services, Indexed',
          subtitle:'Start of selected range = 100',
          source:'Source: BEA NIPA T20804 — DDURRG (Durables), DNDGRG (Nondurables), DSERRG (Services).',
          series:[
            {key:'durables',    label:'Durables'},
            {key:'nondurables', label:'Nondurables'},
            {key:'services',    label:'Services'}
          ]
        }
      ]
    },
    {
      topic: 'consumer-income-spending',
      label: 'Consumer · Income & Spending',
      embed: '/consumer/income-spending-debt/embed/',
      data:  '/data/consumer.json',
      module:'income-spending-debt',
      charts: [
        {
          key:'cis-income-nominal', canvas:'cCsIncomeNominal',
          title:'Personal Income & Consumption — Nominal MoM',
          subtitle:'% change MoM; income, disposable income, consumption — current dollars',
          source:'Source: U.S. Bureau of Economic Analysis via FRED — personal income, DPI, PCE (nominal).',
          series:[
            {key:'income',            label:'Personal income'},
            {key:'disposable_income', label:'Disposable personal income'},
            {key:'consumption',       label:'Personal consumption'}
          ]
        },
        {
          key:'cis-income-real', canvas:'cCsIncomeReal',
          title:'Personal Income & Consumption — Real MoM',
          subtitle:'% change MoM; chained 2017 dollars — deflated by the PCE price index',
          source:'Source: U.S. Bureau of Economic Analysis via FRED — real personal income, DPI, PCE.',
          series:[
            {key:'income',            label:'Real personal income'},
            {key:'disposable_income', label:'Real disposable PI'},
            {key:'consumption',       label:'Real personal consumption'}
          ]
        },
        {
          key:'cis-saving-rate', canvas:'cCsSavingRate',
          title:'Personal Saving Rate',
          subtitle:'Personal saving as a % of disposable personal income, monthly, SA',
          source:'Source: U.S. Bureau of Economic Analysis via FRED — personal saving rate.',
          series:[]
        },
        {
          key:'cis-interest-payments', canvas:'cCsInterestPayments',
          title:'Personal Interest Payments',
          subtitle:'Personal interest payments, $ billions, SAAR',
          source:'Source: U.S. Bureau of Economic Analysis via FRED — personal interest payments (B069RC1).',
          series:[]
        },
        {
          key:'cis-consumer-credit', canvas:'cCsConsumerCredit',
          title:'Consumer Credit — Household Debt Less Mortgage',
          subtitle:'Stacked area, $ trillions: credit card, home equity, auto, student, other — total line over the stack',
          source:'Source: Federal Reserve Bank of New York — Quarterly Report on Household Debt and Credit (non-mortgage components).',
          series:[]
        },
        {
          key:'cis-revolving', canvas:'cCsRevolving',
          title:'Revolving Consumer Credit — Total & YoY %',
          subtitle:'Dual axis — left: total revolving credit ($T, SA); right: YoY % change',
          source:'Source: Federal Reserve G.19 via FRED — revolving consumer credit (REVOLSL).',
          series:[
            {key:'level', label:'Revolving credit ($T)'},
            {key:'yoy',   label:'YoY % change (right)'}
          ]
        },
        {
          key:'cis-credit-change', canvas:'cCsCreditChange',
          title:'Consumer Credit — Monthly Change',
          subtitle:'Stacked bars, $B SA: monthly change in revolving & nonrevolving consumer credit',
          source:'Source: Federal Reserve G.19 via FRED — revolving (REVOLSL) & nonrevolving (NONREVSL) consumer credit, monthly change.',
          series:[
            {key:'revolving',    label:'Revolving'},
            {key:'nonrevolving', label:'Nonrevolving'}
          ]
        },
        {
          key:'cis-delinquency', canvas:'cCsDelinquency',
          title:'Percent of Balances 90+ Days Delinquent',
          subtitle:'Credit card, mortgage, auto, student — % of category balance, quarterly',
          source:'Source: Federal Reserve Bank of New York — Quarterly Report on Household Debt and Credit, 90+ day delinquency.',
          series:[
            {key:'credit_card', label:'Credit cards'},
            {key:'mortgage',    label:'Mortgages'},
            {key:'auto',        label:'Auto loans'},
            {key:'student',     label:'Student loans'}
          ]
        },
        {
          key:'cis-auto-abs', canvas:'cCsAutoAbs',
          title:'Auto Loan Delinquencies — 60+ Days, Prime vs. Subprime',
          subtitle:'% of securitized auto-loan balances 60+ days past due, monthly since 1994 — Fitch U.S. Auto ABS indices',
          source:'Source: Fitch Ratings — U.S. Auto ABS 60+ day delinquency indices (prime and subprime). Subprime = loans securitized in subprime ABS pools (roughly FICO below 640).',
          series:[
            {key:'subprime', label:'Subprime 60+ days'},
            {key:'prime', label:'Prime 60+ days'}
          ]
        }
      ]
    },
    {
      topic: 'consumer-retail-confidence',
      label: 'Consumer · Retail & Confidence',
      embed: '/consumer/retail-confidence/embed/',
      data:  '/data/consumer.json',
      module:'retail-confidence',
      charts: [
        {
          key:'crc-retail-mom', canvas:'cCsRetailMom',
          title:'Retail Sales — Monthly Change',
          subtitle:'MoM % bars (total / ex-MV / control); Total YoY line on the right axis',
          source:'Source: U.S. Census Bureau, Advance Monthly Retail Trade — total, ex-motor-vehicles, and control group.',
          series:[
            {key:'total_mom',   label:'Total retail MoM'},
            {key:'ex_mv_mom',   label:'Ex motor vehicles'},
            {key:'control_mom', label:'Control group (core)'},
            {key:'total_yoy',   label:'Total retail YoY (right)'}
          ]
        },
        {
          key:'crc-retail-sectors', canvas:'cCsRetailSectors',
          title:'Retail Sales — Contribution by Sector',
          subtitle:"Stacked bars sum to total MoM %; each segment is a sector's contribution in pp",
          source:'Source: U.S. Census Bureau — 12 NAICS retail categories, contribution to total retail MoM.',
          series:[]   // sectors are data-driven (retail_sectors) — all stay on
        },
        {
          key:'crc-umich', canvas:'cCsUmich',
          title:'UMich Consumer Sentiment',
          subtitle:'Index, 1966 Q1 = 100; total + Expectations and Current Conditions',
          source:'Source: University of Michigan — Surveys of Consumers.',
          series:[
            {key:'total',   label:'Total (ICS)'},
            {key:'expect',  label:'Expectations (ICE)'},
            {key:'current', label:'Current conditions (ICC)'}
          ]
        },
        {
          key:'crc-conf-board', canvas:'cCsConfBoard',
          title:'Conference Board Consumer Confidence',
          subtitle:'Index, 1985 = 100; CCI + Expectations and Present Situation',
          source:'Source: The Conference Board — Consumer Confidence Index.',
          series:[
            {key:'total',   label:'CCI (total)'},
            {key:'expect',  label:'Expectations index'},
            {key:'present', label:'Present situation index'}
          ]
        }
      ]
    },
    {
      topic: 'consumer-income-divide',
      label: 'Consumer · Income Divide',
      embed: '/consumer/income-divide/embed/',
      data:  '/data/income_divide.json',
      module:'income-divide',
      charts: [
        {
          key:'div-ratio', canvas:'cIdRatio',
          title:'Spending Relative to Middle-Income Households',
          subtitle:'Ratio of real retail spending index to the middle-income index, 3-month average — left: lower income (<$40k); right: higher income ($125k+)',
          source:'Source: Federal Reserve Bank of New York, Economic Heterogeneity Indicators (Numerator panel). Ratios computed by Economics Guru from the published index levels. This is the same construction used on the widely circulated bank card-spending exhibits, but a different underlying panel — it is not a reproduction of them, and the two do not currently agree.',
          series:[
            {key:'low',  label:'Lower income (<$40k) ÷ middle (left)'},
            {key:'high', label:'Higher income ($125k+) ÷ middle (right)'}
          ]
        },
        {
          key:'div-tiers', canvas:'cIdTiers',
          title:'Real Retail Spending by Income Tier',
          subtitle:'Cumulative growth index, January 2020 = 100, monthly',
          source:'Source: Federal Reserve Bank of New York, Economic Heterogeneity Indicators — real retail spending, excluding autos.',
          series:[
            {key:'low',  label:'Low income (<$40k)'},
            {key:'mid',  label:'Middle income ($40k–$125k)'},
            {key:'high', label:'High income ($125k+)'}
          ]
        },
        {
          key:'div-yoy', canvas:'cIdYoy',
          title:'Real Retail Spending — Year-over-Year',
          subtitle:'% change vs. the same month a year earlier, computed from the published index levels',
          source:"Source: Federal Reserve Bank of New York, Economic Heterogeneity Indicators. Year-over-year calculated by Economics Guru from the index, not taken from the workbook's own year-over-year columns.",
          series:[
            {key:'low',  label:'Low income'},
            {key:'mid',  label:'Middle income'},
            {key:'high', label:'High income'}
          ]
        },
        {
          key:'div-top', canvas:'cIdTop',
          title:'Inside the Top — Spending by High-Income Bracket',
          subtitle:'Cumulative growth index, January 2023 = 100 — the only base on which the sub-brackets are published, so these series begin in 2023',
          source:'Source: Federal Reserve Bank of New York, Economic Heterogeneity Indicators — real retail spending by household income bracket.',
          series:[
            {key:'b125_175', label:'$125k–$175k'},
            {key:'b175_225', label:'$175k–$225k'},
            {key:'b225_250', label:'$225k–$250k'},
            {key:'b250p',    label:'$250k+'}
          ]
        },
        {
          key:'div-foodbev', canvas:'cIdFoodBev',
          title:'Staples — Real Food & Beverage Spending by Income Tier',
          subtitle:'Cumulative growth index, January 2020 = 100 — the necessities counterweight to the retail series',
          source:'Source: Federal Reserve Bank of New York, Economic Heterogeneity Indicators — real food and beverage spending.',
          series:[
            {key:'low',  label:'Low income (<$40k)'},
            {key:'mid',  label:'Middle income ($40k–$125k)'},
            {key:'high', label:'High income ($125k+)'}
          ]
        },
        {
          key:'div-inflation', canvas:'cIdInflation',
          title:'Inflation Actually Experienced, by Income Group',
          subtitle:"Year-over-year %, reconstructed as the headline rate plus each group's published inflation gap",
          source:'Source: Federal Reserve Bank of New York, Economic Heterogeneity Indicators — headline inflation and inflation gaps by income group. Group rates are the sum of the two, computed by Economics Guru.',
          series:[
            {key:'bottom40', label:'Bottom 40% of incomes'},
            {key:'mid40',    label:'Middle 40%'},
            {key:'top20',    label:'Top 20%'},
            {key:'headline', label:'Headline (all households)'}
          ]
        },
        {
          key:'div-edu', canvas:'cIdEdu',
          title:'The Education Divide — Unemployment Gap',
          subtitle:'College minus non-college unemployment rate, percentage points; more negative = a wider advantage for college graduates',
          source:'Source: Federal Reserve Bank of New York, Economic Heterogeneity Indicators — unemployment gaps by educational attainment.',
          series:[]
        }
      ]
    },
    {
      topic: 'government',
      label: 'Government',
      embed: '/government/embed/',
      data:  '/data/government.json',
      module:'government',
      charts: [
        {
          key:'debt', canvas:'cGovDebt',
          title:'Federal Debt Outstanding',
          subtitle:'Total public debt, $ trillions, daily — vertical lines mark each trillion crossed',
          source:'Source: U.S. Treasury — Fiscal Data, Debt to the Penny.',
          series:[ {key:'federal_debt', label:'Federal debt (total public debt, $T)'} ]
        },
        {
          key:'employment', canvas:'cGovEmp',
          title:'Government Employment',
          subtitle:'Federal (left) vs. state + local (right), millions of workers',
          source:'Source: BLS Current Employment Statistics — federal, state, local government.',
          series:[
            {key:'federal',     label:'Federal government (left)'},
            {key:'state_local', label:'State + local government (right)'}
          ]
        },
        {
          key:'outlays-receipts', canvas:'cGovOutRcpt',
          title:'Federal Outlays vs. Receipts',
          subtitle:'Trailing-12-month sums, $B — the gap is the deficit',
          source:'Source: U.S. Treasury — Monthly Treasury Statement (outlays, receipts).',
          series:[
            {key:'outlays',  label:'Outlays (trailing 12 mo, $B)'},
            {key:'receipts', label:'Receipts (trailing 12 mo, $B)'}
          ]
        },
        {
          key:'m2', canvas:'cGovM2',
          title:'M2 Money Supply',
          subtitle:'Level ($T, left); YoY and annualized monthly growth, % (right)',
          source:'Source: Federal Reserve via FRED — M2SL.',
          series:[
            {key:'m2_level', label:'M2 level ($T, left)'},
            {key:'m2_yoy',   label:'YoY % (right)'},
            {key:'m2_ann3',  label:'Monthly growth, 3-mo annualized (right)'},
            {key:'m2_ann1',  label:'Monthly growth, 1-mo annualized (right)', off:true}
          ]
        },
        {
          key:'fed-balance-sheet', canvas:'cGovFedBS',
          title:'Federal Reserve Balance Sheet',
          subtitle:'Stacked composition (Treasuries / MBS / other), $B, weekly — green lines = easing, orange = tightening',
          source:'Source: Federal Reserve H.4.1 via FRED — WALCL, TREAST, WSHOMCB.',
          series:[
            {key:'treasuries', label:'U.S. Treasuries'},
            {key:'mbs',        label:'Mortgage-backed securities'},
            {key:'other',      label:'All other assets'},
            {key:'total',      label:'Total assets'}
          ]
        },
        {
          key:'tariffs', canvas:'cGovTariffs',
          title:'Tariff Revenue',
          subtitle:'Customs duties collected, $B, monthly — gold bands = Trump terms, gray = NBER recessions',
          source:'Source: U.S. BEA NIPA customs duties via FRED; trailing-12-month sum derived in-house.',
          series:[
            {key:'duties_monthly', label:'Customs duties (monthly, $B)'},
            {key:'duties_12m',     label:'Trailing 12-mo sum ($B)'}
          ]
        },
        {
          key:'interest', canvas:'cGovInterest',
          title:'Federal Interest Expense',
          subtitle:'Annualized quarterly rate, $B — now the third-largest federal outlay',
          source:'Source: BEA NIPA / Treasury — federal interest payments.',
          series:[ {key:'interest', label:'Interest payments (annualized, $B)'} ]
        },
        {
          key:'debt-gdp', canvas:'cGovDebtGdp',
          title:'Federal Debt as Percent of GDP',
          subtitle:'Total public debt ÷ nominal GDP, %, quarterly',
          source:'Source: Federal Reserve via FRED — GFDEGDQ188S.',
          series:[ {key:'debt_to_gdp', label:'Federal debt / nominal GDP (%)'} ]
        },
        {
          key:'wealth-debt-ratio', canvas:'cGovWealthRatio',
          title:'Top-10% Household Assets per $1 of Federal Debt',
          subtitle:'Total assets of the top 10% of households by wealth ÷ total public debt, quarterly — gray bands = NBER recessions',
          source:'Source: Federal Reserve Distributional Financial Accounts (WFRBLN09027 + WFRBLT01000) and U.S. Treasury (GFDEBTN) via FRED; ratio derived in-house.',
          series:[]
        },
        {
          key:'wealth-debt-levels', canvas:'cGovWealthLevels',
          title:'Top-10% Household Assets vs. Federal Debt',
          subtitle:'Total assets of the top 10% (with its two components) and total public debt, $ trillions, quarterly',
          source:'Source: Federal Reserve Distributional Financial Accounts (WFRBLN09027 + WFRBLT01000) and U.S. Treasury (GFDEBTN) via FRED.',
          series:[
            {key:'top10', label:'Top 10% total assets'},
            {key:'p90_99', label:'of which: 90th–99th percentiles'},
            {key:'top1', label:'of which: top 1%'},
            {key:'fed_debt', label:'Federal debt (total public debt)'}
          ]
        }
      ]
    },
    {
      topic: 'housing-existing',
      label: 'Housing · Existing Homes',
      embed: '/housing/existing/embed/',
      data:  '/data/housing_existing.json',
      module:'existing',
      charts: [
        {
          key:'eh-sales', canvas:'cEhSales',
          title:'Existing Home Sales',
          subtitle:'Seasonally adjusted annual rate, units',
          source:'Source: NAR via FRED — EXHOSLUSM495S.',
          series:[ {key:'sales', label:'Existing home sales (SAAR)'} ]
        },
        {
          key:'eh-median-price', canvas:'cEhMedianPrice',
          title:'Existing Home Sales & Median Price',
          subtitle:'Sales SAAR (left); median sales price USD (right)',
          source:'Sources: NAR via FRED — EXHOSLUSM495S (sales); HOSMEDUSM052N (NSA price); SA price computed in-house.',
          series:[
            {key:'sales_left',  label:'Existing home sales (SAAR, left)'},
            {key:'median_nsa',  label:'Median price (NSA, right)'},
            {key:'median_sa',   label:'Median price (SA, right)'}
          ]
        },
        {
          key:'eh-cs-level', canvas:'cEhCsLevel',
          title:'Case-Shiller US National HPI',
          subtitle:'Index level; Jan 2000 = 100, NSA',
          source:'Source: S&P Cotality Case-Shiller via FRED — CSUSHPINSA.',
          series:[ {key:'cs_level', label:'Case-Shiller US National HPI'} ]
        },
        {
          key:'eh-inventory', canvas:'cEhInventory',
          title:'Inventory & Months Supply',
          subtitle:'Active listings (left) and months of supply (right), NSA',
          source:'Source: NAR via FRED — HOSINVUSM495N, HOSSUPUSM673N.',
          series:[
            {key:'active_inventory', label:'Active inventory (units, left)'},
            {key:'months_supply',    label:'Months supply (right)'}
          ]
        },
        {
          key:'eh-cs-yoy', canvas:'cEhCsYoy',
          title:'Case-Shiller HPI — YoY % Change',
          subtitle:'U.S. National HPI and 20-City Composite, SA',
          source:'Source: S&P Cotality Case-Shiller via FRED — CSUSHPISA (National, SA), SPCS20RSA (20-City, SA).',
          series:[
            {key:'national_yoy', label:'U.S. National HPI YoY (SA)'},
            {key:'city20_yoy',   label:'20-City Composite YoY (SA)'}
          ]
        },
        {
          key:'eh-mortgage', canvas:'cEhMortgage',
          title:'30-Year Fixed Mortgage Rate',
          subtitle:'Freddie Mac PMMS, monthly average of weekly surveys',
          source:'Source: Freddie Mac via FRED — MORTGAGE30US.',
          series:[ {key:'mortgage_30y', label:'30-year fixed mortgage rate'} ]
        },
        {
          key:'eh-cs-metros-yoy', canvas:'cEhCsMetrosYoy',
          title:'Case-Shiller HPI — YoY % Change by Metro',
          subtitle:'Selected U.S. metro markets; SA; year-over-year percent change',
          source:'Source: S&P Cotality Case-Shiller via FRED — individual metros (*XRSA series, SA). Click any legend label to hide that metro.',
          series:[]   // metros are data-driven (case_shiller_metros_order) — all stay on
        }
      ]
    },
    {
      topic: 'housing-new-homes',
      label: 'Housing · New Homes',
      embed: '/housing/new-homes/embed/',
      data:  '/data/housing_new.json',
      module:'new-homes',
      charts: [
        {
          key:'nh-sales', canvas:'cNhSales',
          title:'New Home Sales',
          subtitle:'Seasonally adjusted annual rate, units',
          source:'Source: US Census Bureau, New Residential Sales (SOLD/ASOLD).',
          series:[ {key:'sales_saar', label:'New home sales (SAAR)'} ]
        },
        {
          key:'nh-median-price', canvas:'cNhMedianPrice',
          title:'Median & Average Sales Price',
          subtitle:'NSA, USD — the gap tracks upper-tail pricing',
          source:'Source: US Census Bureau, New Residential Sales (SOLD/MEDIAN and SOLD/AVERAG, NSA).',
          series:[
            {key:'average_price', label:'Average sales price (NSA)'},
            {key:'median_price',  label:'Median sales price (NSA)'}
          ]
        },
        {
          key:'nh-inventory', canvas:'cNhInventory',
          title:'Inventory by Stage of Construction',
          subtitle:'Houses for sale at end of period, SA',
          source:'Source: US Census Bureau (FORSALE: TOTAL / COMPED / UNDERC, SA).',
          series:[
            {key:'total_sa',   label:'Total for sale (SA, thousands)'},
            {key:'underc_sa',  label:'Under construction (SA)'},
            {key:'comped_sa',  label:'Completed (SA)'}
          ]
        },
        {
          key:'nh-months-supply', canvas:'cNhMonthsSupply',
          title:'Months Supply',
          subtitle:'At current sales rate, NSA & SA, months',
          source:'Source: US Census Bureau (FORSALE/MONSUP).',
          series:[
            {key:'months_supply_sa',  label:'Months supply (SA)'},
            {key:'months_supply_nsa', label:'Months supply (NSA)'}
          ]
        },
        {
          key:'nh-regional', canvas:'cNhRegional',
          title:'New Home Sales by Region',
          subtitle:'SAAR — Northeast, Midwest, South, West',
          source:'Source: US Census Bureau via FRED — HSN1FNE / HSN1FMW / HSN1FS / HSN1FW.',
          series:[
            {key:'sales_s',  label:'South (SAAR, thousands)'},
            {key:'sales_w',  label:'West'},
            {key:'sales_mw', label:'Midwest'},
            {key:'sales_ne', label:'Northeast'}
          ]
        },
        {
          key:'nh-sales-yoy', canvas:'cNhSalesYoy',
          title:'New Home Sales — YoY % Change',
          subtitle:'Year-over-year percent change in SAAR — cycle indicator',
          source:'Source: US Census Bureau, derived from sales SAAR.',
          series:[ {key:'sales_yoy', label:'New home sales YoY'} ]
        },
        {
          key:'nh-nahb-hmi', canvas:'cNhNahbHmi',
          title:'NAHB/Wells Fargo Housing Market Index',
          subtitle:'Builder sentiment — 0 to 100, 50 = neutral',
          source:'Source: NAHB — scraped monthly from press release; historical baseline from data/historical/nahb_hmi.csv.',
          series:[ {key:'nahb_hmi', label:'NAHB Housing Market Index'} ]
        },
        {
          key:'nh-nahb-sub', canvas:'cNhNahbSub',
          title:'NAHB Sub-Indices',
          subtitle:'Current sales, expectations next 6 months, buyer traffic — 0 to 100',
          source:'Source: NAHB — scraped monthly; historical from data/historical/nahb_hmi.csv.',
          series:[
            {key:'nahb_current', label:'Current sales (NAHB)'},
            {key:'nahb_next6',   label:'Sales expectations 6M (NAHB)'},
            {key:'nahb_traffic', label:'Buyer traffic (NAHB)'}
          ]
        },
        {
          key:'nh-nahb-regional', canvas:'cNhNahbRegional',
          title:'NAHB HMI by Region',
          subtitle:'Regional builder sentiment — Northeast, Midwest, South, West',
          source:'Source: NAHB — scraped monthly; historical from data/historical/nahb_hmi.csv.',
          series:[
            {key:'nahb_s',  label:'South HMI'},
            {key:'nahb_w',  label:'West HMI'},
            {key:'nahb_mw', label:'Midwest HMI'},
            {key:'nahb_ne', label:'Northeast HMI'}
          ]
        }
      ]
    },
    {
      topic: 'housing-permits-starts',
      label: 'Housing · Permits & Starts',
      embed: '/housing/permits-starts/embed/',
      data:  '/data/housing_permits.json',
      module:'permits-starts',
      charts: [
        {
          key:'ps-permits', canvas:'cPsPermits',
          title:'Building Permits',
          subtitle:'Privately-owned units authorized — SAAR; total, single- and multi-family',
          source:'Source: US Census Bureau, Building Permits Survey via FRED — PERMIT, PERMIT1, derived multi-family.',
          series:[
            {key:'permits_total', label:'Total permits (SAAR)'},
            {key:'permits_sf',    label:'Single-family'},
            {key:'permits_mf',    label:'Multi-family (2+ units)'}
          ]
        },
        {
          key:'ps-permits-mom', canvas:'cPsPermitsMom',
          title:'Building Permits — MoM % Change by Type',
          subtitle:'Percent change from prior month, by permit category',
          source:'Source: US Census Bureau via FRED — PERMIT, PERMIT1, PERMIT24, PERMIT5 (and derived multi-family total).',
          series:[
            {key:'total',    label:'Total permits'},
            {key:'sf',       label:'Single-family'},
            {key:'mf_total', label:'Multi-family total'},
            {key:'mf_24',    label:'Multi-family 2-4 units'},
            {key:'mf_5plus', label:'Multi-family 5+ units'}
          ]
        },
        {
          key:'ps-permits-mf', canvas:'cPsPermitsMf',
          title:'Multi-Family Permits Detail',
          subtitle:'5+ unit (left) vs. 2-4 unit (right) buildings — SAAR, dual axis',
          source:'Source: US Census Bureau, Building Permits Survey via FRED — PERMIT24, PERMIT5.',
          series:[
            {key:'mf_5plus', label:'5+ unit buildings (left)'},
            {key:'mf_24',    label:'2-4 unit buildings (right)'}
          ]
        },
        {
          key:'ps-starts', canvas:'cPsStarts',
          title:'Housing Starts',
          subtitle:'Privately-owned units started — SAAR; total, single- and multi-family',
          source:'Source: US Census Bureau, Survey of Construction via FRED — HOUST, HOUST1F, derived multi-family.',
          series:[
            {key:'starts_total', label:'Total starts (SAAR)'},
            {key:'starts_sf',    label:'Single-family'},
            {key:'starts_mf',    label:'Multi-family (2+ units)'}
          ]
        },
        {
          key:'ps-starts-mom', canvas:'cPsStartsMom',
          title:'Housing Starts — MoM % Change by Type',
          subtitle:'Total, single-family, multi-family — percent change from prior month',
          source:'Source: US Census Bureau via FRED — HOUST, HOUST1F (and derived multi-family).',
          series:[
            {key:'total', label:'Total'},
            {key:'sf',    label:'Single-family'},
            {key:'mf',    label:'Multi-family'}
          ]
        },
        {
          key:'ps-completions', canvas:'cPsCompletions',
          title:'Housing Completions',
          subtitle:'Privately-owned units completed — SAAR; total, single- and multi-family',
          source:'Source: US Census Bureau, Survey of Construction via FRED — COMPUTSA, COMPU1USA; multi-family derived as total minus single-family. History from January 1968.',
          series:[
            {key:'comp_total', label:'Total completions'},
            {key:'comp_sf', label:'Single-family'},
            {key:'comp_mf', label:'Multi-family (2+ units)'}
          ]
        },
        {
          key:'ps-starts-vs-comp', canvas:'cPsStartsVsComp',
          title:'Starts vs. Completions',
          subtitle:'Total SAAR (left) and the pipeline gap, starts minus completions (right)',
          source:'Source: US Census Bureau via FRED — HOUST and COMPUTSA. A positive gap means units are accumulating in the under-construction backlog; negative means the backlog is draining.',
          series:[
            {key:'starts', label:'Total starts (left)'},
            {key:'completions', label:'Total completions (left)'},
            {key:'gap', label:'Pipeline gap: starts − completions (right)'}
          ]
        },
        {
          key:'ps-permits-vs-starts', canvas:'cPsPvsS',
          title:'Permits vs. Starts',
          subtitle:'Total SAAR — permits lead starts by ~1 month',
          source:'Source: US Census Bureau via FRED — PERMIT and HOUST, both SAAR.',
          series:[
            {key:'permits_total', label:'Total permits (SAAR)'},
            {key:'starts_total',  label:'Total starts (SAAR)'}
          ]
        },
        {
          key:'ps-yoy', canvas:'cPsYoy',
          title:'Year-over-Year % Change',
          subtitle:'Permits and starts, total SAAR — cycle indicator',
          source:'Source: US Census Bureau via FRED — derived from SAAR totals.',
          series:[
            {key:'permits_yoy', label:'Permits YoY %'},
            {key:'starts_yoy',  label:'Starts YoY %'}
          ]
        },
        {
          key:'ps-ratio', canvas:'cPsRatio',
          title:'Permits-to-Starts Ratio',
          subtitle:'Total permits ÷ total starts — above 1.0 = authorizing faster than breaking ground',
          source:'Source: US Census Bureau via FRED — PERMIT ÷ HOUST.',
          series:[ {key:'ratio', label:'Permits ÷ Starts'} ]
        }
      ]
    },
    {
      topic: 'housing-mortgage-activity',
      label: 'Housing · Mortgage Activity',
      embed: '/housing/mortgage-activity/embed/',
      data:  '/data/housing_mortgage_activity.json',
      module:'mortgage-activity',
      charts: [
        {
          key:'ma-apps', canvas:'cMaApps',
          title:'MBA Mortgage Applications',
          subtitle:'Refinance index (left) & purchase index (right) — index 3/16/1990 = 100, SA',
          source:'Source: Mortgage Bankers Association — Weekly Applications Survey. History to Jan 1990 seeded in-house; weekly updates from the MBA press release.',
          series:[
            {key:'refinance', label:'Refinance index (left)'},
            {key:'purchase',  label:'Purchase index (right)'}
          ]
        },
        {
          key:'ma-rates', canvas:'cMaRates',
          title:'30-Year vs 15-Year Fixed Mortgage Rate',
          subtitle:'Freddie Mac PMMS, weekly',
          source:'Source: Freddie Mac via FRED — MORTGAGE30US, MORTGAGE15US.',
          series:[
            {key:'mortgage_30y', label:'30-year fixed'},
            {key:'mortgage_15y', label:'15-year fixed'}
          ]
        },
        {
          key:'ma-spread', canvas:'cMaSpread',
          title:'30-Year Mortgage − 10-Year Treasury Spread',
          subtitle:'Weekly; blew out historically wide post-2022',
          source:'Source: Freddie Mac + U.S. Treasury via FRED — MORTGAGE30US − DGS10 (DGS10 averaged over the trailing 5 business days).',
          series:[ {key:'spread', label:'30Y mortgage − 10Y Treasury (pp)'} ]
        },
        {
          key:'ma-golden-handcuff', canvas:'cMaGoldenHandcuff',
          title:'“Golden Handcuff”: Market Rate vs Effective Rate on Outstanding Debt',
          subtitle:'Monthly; 30Y PMMS vs effective rate on outstanding mortgage debt',
          source:'Sources: Freddie Mac via FRED — MORTGAGE30US (monthly mean). U.S. BEA — NIPA mortgage interest paid, owner- and tenant-occupied residential housing.',
          series:[
            {key:'mortgage_30y_m', label:'30-year fixed mortgage rate (monthly avg)'},
            {key:'eff_rate',       label:'Effective rate on outstanding mortgage debt'}
          ]
        },
        {
          key:'ma-delinquency', canvas:'cMaDelinquency',
          title:'Mortgage Delinquency Rate',
          subtitle:'Single-family residential at all commercial banks; quarterly, SA',
          source:'Source: Federal Reserve Board via FRED — DRSFRMACBS.',
          series:[ {key:'delinquency_rate', label:'Single-family mortgage delinquency rate'} ]
        },
        {
          key:'ma-debt', canvas:'cMaDebt',
          title:'Mortgage Debt Outstanding',
          subtitle:'1-4 family residential mortgage balance; quarterly, $ trillions, NSA',
          source:'Source: Federal Reserve Bank of New York — Quarterly Report on Household Debt and Credit (HHDC), mortgage component.',
          series:[ {key:'mortgage_debt_out', label:'1-4 family residential mortgage debt'} ]
        },
        {
          key:'ma-affordability', canvas:'cMaAffordability',
          title:'Housing Affordability Index',
          subtitle:'NAR fixed-rate index, SA; 100 = median income exactly qualifies for median-priced home',
          source:'Source: National Association of Realtors. History to Jan 1981; new months scraped from the NAR press release and seasonally adjusted in-house.',
          series:[ {key:'affordability_index', label:'NAR fixed-rate affordability index'} ]
        },
        {
          key:'ma-price-income', canvas:'cMaPriceIncome',
          title:'Median Home Price ÷ Median Household Income',
          subtitle:'Quarterly ratio; both nominal, current dollars',
          source:'Sources: U.S. Census Bureau / HUD — MSPUS (quarterly NSA); U.S. Census Bureau quarterly nominal median household income (seeded in-house, extended via Census P-60).',
          series:[ {key:'price_income_ratio', label:'Median home price ÷ median HH income'} ]
        }
      ]
    },
    {
      topic: 'housing-rents',
      label: 'Housing · Rents',
      embed: '/housing/rents/embed/',
      data:  '/data/housing_rents.json',
      module:'rents',
      charts: [
        {
          key:'rent-yoy', canvas:'cRentYoy',
          title:'Apartment Rents — Year-over-Year % Change',
          subtitle:'Apartment List national rent estimate, NSA; CPI rent of primary residence for comparison',
          source:'Sources: Apartment List, Inc. — Historic Rent Estimates (new-lease asking rents, all bedroom sizes); BLS via FRED — CUSR0000SEHA. Market rents typically lead CPI rent by about a year.',
          series:[
            {key:'al_us_yoy', label:'Apartment List national rent YoY'},
            {key:'cpi_rent_yoy', label:'CPI rent of primary residence YoY'}
          ]
        },
        {
          key:'rent-measures', canvas:'cRentMeasures',
          title:'Three Measures of Rent Inflation',
          subtitle:'Year-over-year % change',
          source:'Sources: Apartment List (apartments, NSA); Zillow Observed Rent Index (all rental types incl. single-family, smoothed, SA); BLS CPI rent of primary residence (SA). Each is published on its own schedule, so the latest month differs.',
          series:[
            {key:'apartment_list', label:'Apartment List (new leases)'},
            {key:'zori', label:'Zillow ZORI (asking rents)'},
            {key:'cpi_rent', label:'CPI rent of primary residence'}
          ]
        },
        {
          key:'rent-level', canvas:'cRentLevel',
          title:'Median Apartment Rent',
          subtitle:'Dollars per month, NSA — U.S., Atlanta metro, Georgia',
          source:'Source: Apartment List, Inc. — Historic Rent Estimates (Atlanta–Sandy Springs–Alpharetta MSA).',
          series:[
            {key:'us', label:'United States'},
            {key:'atl', label:'Atlanta metro'},
            {key:'ga', label:'Georgia'}
          ]
        },
        {
          key:'rent-yoy-metro', canvas:'cRentYoyAtl',
          title:'Rent Growth — U.S. vs. Atlanta vs. Georgia',
          subtitle:'Year-over-year % change, NSA',
          source:'Source: Apartment List, Inc. — Historic Rent Estimates.',
          series:[
            {key:'us', label:'United States'},
            {key:'atl', label:'Atlanta metro'},
            {key:'ga', label:'Georgia'}
          ]
        }
      ]
    },
    {
      topic: 'labor',
      label: 'Labor',
      embed: '/labor/embed/',
      data:  '/data/labor.json',
      module:'labor',
      charts: [
        {
          key:'lab-ur-lfp', canvas:'cUrLfp',
          title:'Unemployment & Participation',
          subtitle:'Seasonally adjusted, percent — dual axis',
          source:'Source: BLS — LNS14000000 (U-3), LNS13327709 (U-6), LNS11300000 (LFP).',
          series:[
            {key:'u3',  label:'Unemployment (U-3)'},
            {key:'u6',  label:'U-6'},
            {key:'lfp', label:'Participation'}
          ]
        },
        {
          key:'lab-recent-grads', canvas:'cRecentGrads',
          title:'Unemployment: Recent College Grads vs. All Workers',
          subtitle:"Percent, seasonally adjusted, 3-month moving average; recent grads are ages 22-27 with a bachelor's degree or higher",
          source:'Source: Federal Reserve Bank of New York, The Labor Market for Recent College Graduates (Census/BLS Current Population Survey via IPUMS). Excludes people enrolled in school; Oct 2025 estimated by the NY Fed (survey not conducted). Shading: recessions.',
          series:[
            {key:'recent_grads',  label:'Recent college grads (22-27)'},
            {key:'all_workers',   label:'All workers (16-65)'},
            {key:'college_grads', label:'All college grads (22-65)'},
            {key:'young_workers', label:'Young workers, no degree (22-27)'}
          ]
        },
        {
          key:'lab-payrolls', canvas:'cPayrolls',
          title:'Monthly Change in Nonfarm Payrolls',
          subtitle:'Seasonally adjusted; thousands of jobs',
          source:'Source: BLS Current Employment Statistics — CES0000000001.',
          series:[ {key:'payrolls', label:'Nonfarm payrolls'} ]
        },
        {
          key:'lab-payrolls-hh', canvas:'cPayrollsHh',
          title:'Payrolls vs Household Employment',
          subtitle:'Monthly change; seasonally adjusted; thousands',
          source:'Source: BLS — CES0000000001 (payrolls), LNS12000000 (household employment).',
          series:[
            {key:'payrolls',  label:'Nonfarm payrolls'},
            {key:'household', label:'Household employment'}
          ]
        },
        {
          key:'lab-pay-3mma', canvas:'cPay3mma',
          title:'Payrolls — 3-Month Moving Average',
          subtitle:'Monthly change; seasonally adjusted; thousands',
          source:'Source: BLS CES — CES0000000001 (3-month trailing average).',
          series:[ {key:'pay_3mma', label:'3-mo avg'} ]
        },
        {
          key:'lab-health-share', canvas:'cJobsSectorShare',
          title:'Health Care vs. Everything Else — Last 12 Months',
          subtitle:'Change in payroll employment, thousands, SA; health care vs. every other sector combined',
          source:'Source: BLS CES — CES6562000001 (health care & social assistance), CES0000000001 (total nonfarm), SA. When the middle bar is below zero, every other sector combined lost jobs.',
          series:[]
        },
        {
          key:'lab-sectors', canvas:'cJobsSectors',
          title:'Job Growth by Sector — Last 12 Months',
          subtitle:'Change in payroll employment, thousands, SA; latest month vs. a year earlier',
          source:'Source: BLS CES supersectors (Table B-1), seasonally adjusted.',
          series:[]
        },
        {
          key:'lab-jobs-12m', canvas:'cJobs12m',
          title:'12-Month Job Growth — Health Care vs. Everything Else',
          subtitle:'Change in payroll employment over the prior 12 months, thousands, SA',
          source:'Source: BLS CES — CES0000000001 (total), CES6562000001 (health care & social assistance); "all other" = total minus health care.',
          series:[
            {key:'total', label:'Total nonfarm'},
            {key:'health', label:'Health care & social assistance'},
            {key:'other', label:'All other sectors'}
          ]
        },
        {
          key:'lab-wages', canvas:'cWages',
          title:'Wages & Hours',
          subtitle:'Total private; AHE YoY (left) and avg weekly hours (right)',
          source:'Source: BLS CES — CES0500000003 (AHE), CES0500000002 (hours).',
          series:[
            {key:'ahe_yoy', label:'Avg hourly earnings YoY'},
            {key:'hours',   label:'Avg weekly hours'}
          ]
        },
        {
          key:'lab-real-wages', canvas:'cRealWages',
          title:'Real Wage Growth',
          subtitle:'Avg hourly earnings in 1982-84 dollars; year-over-year percent change, SA',
          source:'Source: BLS CES — CES0500000013 (AHE deflated by CPI-U). Published with the CPI release, about a week after the jobs report.',
          series:[]
        },
        {
          key:'lab-ft-pt', canvas:'cFtPt',
          title:'Full-Time vs Part-Time Employment',
          subtitle:'Seasonally adjusted; start of selected range = 100',
          source:'Source: BLS CPS — LNS12500000 (FT), LNS12600000 (PT).',
          series:[
            {key:'full_time', label:'Full-time'},
            {key:'part_time', label:'Part-time'}
          ]
        },
        {
          key:'lab-nativity', canvas:'cNativity',
          title:'Foreign-Born vs Native-Born Employment',
          subtitle:'Year-over-year percent change; NSA',
          source:'Source: BLS CPS Table A-7 — LNU02073395 (foreign born), LNU02073413 (native born).',
          series:[
            {key:'foreign_born', label:'Foreign-born'},
            {key:'native_born',  label:'Native-born'}
          ]
        },
        {
          key:'lab-lf-nativity', canvas:'cLaborForceNat',
          title:'Labor Force by Nativity',
          subtitle:'Year-over-year percent change in the 3-month moving average; NSA',
          source:'Source: BLS CPS — LNU01073413 (native born), LNU01073395 (foreign born), LNU01000000 (total).',
          series:[
            {key:'lf_native',  label:'Native born'},
            {key:'lf_foreign', label:'Foreign born'},
            {key:'lf_total',   label:'Total'}
          ]
        },
        {
          key:'lab-lfp-age', canvas:'cLfpAge',
          title:'Labor Force Participation Rate by Age',
          subtitle:'Percent; monthly since 1948 — shaded bands mark NBER recessions',
          source:'Source: BLS CPS — LNS11300012 (16-19), LNS11300036 (20-24), LNS11300060 (25-54), all seasonally adjusted. BLS publishes 55-64 (LNU01300095) and 65+ (LNU01300097) unadjusted only; both are shown as a 12-month trailing average.',
          series:[
            {key:'a1619', label:'16-19 yrs.'},
            {key:'a2024', label:'20-24 yrs.'},
            {key:'a2554', label:'25-54 yrs. (prime age)'},
            {key:'a5564', label:'55-64 yrs. (12-mo avg)'},
            {key:'a65p',  label:'65 yrs. & over (12-mo avg)'}
          ]
        },
        {
          key:'lab-jolts', canvas:'cJolts',
          title:'JOLTS — Openings, Hires, Quits',
          subtitle:'Total nonfarm; millions, seasonally adjusted',
          source:'Source: BLS JOLTS — JTSJOL / JTSHIL / JTSQUL.',
          series:[
            {key:'openings', label:'Openings'},
            {key:'hires',    label:'Hires'},
            {key:'quits',    label:'Quits'}
          ]
        },
        {
          key:'lab-challenger', canvas:'cChallenger',
          title:'Announced Job Cuts',
          subtitle:'U.S. employers\' announced cuts, NSA monthly, with the 3-month average — announcements are intentions, and lead actual separations',
          source:'Source: Challenger, Gray & Christmas, Inc. — Job Cut Report.',
          series:[
            {key:'cuts', label:'Announced cuts'},
            {key:'cuts_3mma', label:'3-month average'}
          ]
        }
      ]
    },
    {
      topic: 'rates-equities',
      label: 'Rates · Equities',
      embed: '/rates/equities/embed/',
      data:  '/data/equities.json',
      module:'equities',
      charts: [
        {
          key:'eq-spx', canvas:'cEqSpx',
          title:'S&P 500',
          subtitle:'Daily close, index level',
          source:'Source: Yahoo Finance — S&P 500 daily close.',
          series:[ {key:'spx', label:'S&P 500'} ]
        },
        {
          key:'eq-rebased', canvas:'cEqRebased',
          title:'Major Indices — Rebased to 100',
          subtitle:'S&P 500, Nasdaq, Dow & Russell 2000, each = 100 at start of window',
          source:'Source: Yahoo Finance — S&P 500, Nasdaq Composite, Dow Jones, Russell 2000.',
          series:[
            {key:'spx',     label:'S&P 500'},
            {key:'nasdaq',  label:'Nasdaq Composite'},
            {key:'dow',     label:'Dow Jones'},
            {key:'russell', label:'Russell 2000'}
          ]
        },
        {
          key:'eq-vix', canvas:'cEqVix',
          title:'VIX — Volatility Index',
          subtitle:'CBOE 30-day implied volatility; below 20 = calm, above 30 = stress',
          source:'Source: CBOE via FRED — VIXCLS.',
          series:[ {key:'vix', label:'VIX'} ]
        },
        {
          key:'eq-drawdown', canvas:'cEqDrawdown',
          title:'S&P 500 — Drawdown From All-Time High',
          subtitle:'Percent below the running peak; reference lines at -10% and -20%',
          source:'Source: Yahoo Finance — derived from S&P 500 daily close.',
          series:[ {key:'drawdown', label:'S&P 500 drawdown'} ]
        },
        {
          key:'eq-wilshire-pe', canvas:'cEqWilshirePE',
          title:'Wilshire 5000 / After-Tax Corporate Profits',
          subtitle:'Economy-wide "P/E"; long-run average ~12; bands: cheap <9, fair 9-15, over-valued 15-18, frothy >18',
          source:'Source: Yahoo Finance (Wilshire 5000) ÷ BEA NIPA after-tax corporate profits with IVA & CCAdj (CPATAX) via FRED.',
          series:[]   // valuation bands draw first, data line last — composite, all stay on
        },
        {
          key:'eq-nasdaq-russell', canvas:'cEqNdqRut',
          title:'Nasdaq vs. Russell 2000 — Rebased to 100',
          subtitle:'Tech-heavy large caps vs. small caps',
          source:'Source: Yahoo Finance — Nasdaq Composite, Russell 2000.',
          series:[
            {key:'nasdaq',  label:'Nasdaq Composite'},
            {key:'russell', label:'Russell 2000'}
          ]
        }
      ]
    },
    {
      topic: 'rates-treasuries',
      label: 'Rates · Treasuries',
      embed: '/rates/treasuries/embed/',
      data:  '/data/treasuries.json',
      module:'treasuries',
      charts: [
        {
          key:'trs-curve', canvas:'cTrCurve',
          title:'Yield Curve — Today vs. One Year Ago',
          subtitle:'Treasury constant-maturity yields, %',
          source:'Source: Federal Reserve via FRED — constant-maturity yields (3M / 2Y / 5Y / 10Y / 30Y).',
          series:[
            {key:'today',    label:'Today'},
            {key:'year_ago', label:'~1 year ago'}
          ]
        },
        {
          key:'trs-10y', canvas:'cTr10y',
          title:'10-Year Treasury Yield',
          subtitle:'Constant-maturity yield, %',
          source:'Source: Federal Reserve via FRED — DGS10.',
          series:[]
        },
        {
          key:'trs-spread', canvas:'cTrSpread',
          title:'10-Year Minus 2-Year Spread',
          subtitle:'Recession indicator — below zero = inverted curve',
          source:'Source: Federal Reserve via FRED — T10Y2Y.',
          series:[]
        },
        {
          key:'trs-ffr-vs-10y', canvas:'cTrFfrVs10y',
          title:'Fed Funds vs. 10-Year Treasury',
          subtitle:'Policy rate vs. long-term market yield',
          source:'Source: Federal Reserve via FRED — DGS10, DFF.',
          series:[
            {key:'y10y', label:'10-year Treasury'},
            {key:'ffr',  label:'Fed funds (effective)'}
          ]
        },
        {
          key:'trs-fed-target', canvas:'cTrFedTarget',
          title:'Federal Funds Target Range and the Next 12 Months',
          subtitle:'Target range, effective rate and 2026 hikes; outlook = market-implied path vs. FOMC median',
          source:'Source: Federal Reserve via FRED (DFEDTARU, DFEDTARL, DFF); FOMC Summary of Economic Projections, year-end median and range (FEDTARMD/RL/RH); Atlanta Fed Market Probability Tracker, expected 3-month avg. SOFR from CME options.',
          series:[
            {key:'upper',    label:'FOMC target range (upper bound)'},
            {key:'lower',    label:'Target range, lower bound'},
            {key:'effr',     label:'Effective fed funds rate'},
            {key:'mkt_mean', label:'Market-implied path (mean)'},
            {key:'mkt_p75',  label:'Market path, 75th percentile'},
            {key:'mkt_p25',  label:'Market path, 25th percentile'},
            {key:'fomc',     label:'FOMC median projection, year end'}
          ]
        },
        {
          key:'trs-real', canvas:'cTrReal',
          title:'Real 10-Year Yield & Inflation Expectations',
          subtitle:'Nominal 10Y = real yield (TIPS) + 10Y breakeven; available 2003-',
          source:'Source: Federal Reserve via FRED — DGS10, DFII10, T10YIE.',
          series:[
            {key:'nominal',   label:'Nominal 10Y Treasury'},
            {key:'real',      label:'Real 10Y (TIPS)'},
            {key:'breakeven', label:'10Y breakeven inflation'}
          ]
        },
        {
          key:'trs-credit', canvas:'cTrCredit',
          title:'Corporate Credit Spreads (IG vs. HY)',
          subtitle:'Option-adjusted spread to Treasuries, % — dual axis',
          source:'Source: ICE BofA via FRED — BAMLC0A0CM (IG OAS), BAMLH0A0HYM2 (HY OAS).',
          series:[
            {key:'hy_oas', label:'High yield OAS (left)'},
            {key:'ig_oas', label:'Investment grade OAS (right)'}
          ]
        }
      ]
    },
    {
      topic: 'rates-commodities',
      label: 'Rates · Commodities',
      embed: '/rates/commodities/embed/',
      data:  '/data/commodities.json',
      module:'commodities',
      charts: [
        {
          key:'cmd-gold-silver', canvas:'cCmGoldSilver',
          title:'Gold & Silver',
          subtitle:'Spot prices, $/oz — gold left axis, silver right (different scales)',
          source:'Source: London Fix via Kitco (history) + MetalPriceAPI (daily spot).',
          series:[
            {key:'gold',   label:'Gold ($/oz, left)'},
            {key:'silver', label:'Silver ($/oz, right)'}
          ]
        },
        {
          key:'cmd-gs-ratio', canvas:'cCmGsRatio',
          title:'Gold-to-Silver Ratio',
          subtitle:'Ounces of silver per ounce of gold; <~60 silver-strong, >~80 risk-off',
          source:'Source: derived from gold and silver spot prices.',
          series:[]
        },
        {
          key:'cmd-bitcoin-gold', canvas:'cCmBitcoinGold',
          title:'Bitcoin vs. Gold',
          subtitle:'Bitcoin price in dollars (left axis) vs. gold spot, $/oz (right axis)',
          source:'Source: Coinbase via FRED — CBBTCUSD (Bitcoin); London Fix via Kitco + MetalPriceAPI (gold).',
          series:[
            {key:'bitcoin', label:'Bitcoin ($, left)'},
            {key:'gold',    label:'Gold ($/oz, right)'}
          ]
        },
        {
          key:'cmd-crude', canvas:'cCmCrude',
          title:'Crude Oil — WTI vs. Brent',
          subtitle:'Spot prices, $/barrel — US vs. international benchmark',
          source:'Source: EIA via FRED — DCOILWTICO (WTI), DCOILBRENTEU (Brent).',
          series:[
            {key:'wti',   label:'WTI crude ($/bbl)'},
            {key:'brent', label:'Brent crude ($/bbl)'}
          ]
        },
        {
          key:'cmd-natgas', canvas:'cCmNatgas',
          title:'Henry Hub Natural Gas',
          subtitle:'US spot price, $/MMBtu — weather-driven, domestic-supply sensitive',
          source:'Source: EIA via FRED — DHHNGSP.',
          series:[]
        },
        {
          key:'cmd-platinum', canvas:'cCmPlatinum',
          title:'Platinum',
          subtitle:'Spot price, $/oz — heavy industrial demand makes it more cyclical than gold',
          source:'Source: London PM Fix via Kitco + MetalPriceAPI (daily spot).',
          series:[]
        },
        {
          key:'cmd-composite', canvas:'cCmComposite',
          title:'Energy vs. Metals (Rebased to 100)',
          subtitle:'Each indexed to 100 at the start of the window — relative performance',
          source:'Source: energy = WTI/Brent avg; precious metals = blended gold/silver/platinum.',
          series:[
            {key:'energy', label:'Energy (WTI/Brent avg)'},
            {key:'metals', label:'Precious metals (gold/silver/platinum)'}
          ]
        }
      ]
    },
    {
      topic: 'gdp',
      label: 'GDP',
      embed: '/gdp/embed/',
      data:  '/data/gdp.json',
      module:'gdp',
      charts: [
        {
          key:'gdp-headline', canvas:'cGdpHeadline',
          title:'Real GDP — Quarter-over-Quarter Growth',
          subtitle:'% change from preceding quarter, SAAR',
          source:'Source: U.S. Bureau of Economic Analysis — real GDP, % change at annual rate.',
          series:[ {key:'gdp_qoq', label:'Real GDP, % change at annual rate'} ]
        },
        {
          key:'gdp-profits', canvas:'cGdpProfits',
          title:'Real Corporate Profits — QoQ Growth',
          subtitle:'With IVA & CCAdj, deflated by GDP price index; % change at annual rate',
          source:'Source: U.S. Bureau of Economic Analysis — corporate profits with IVA & CCAdj, deflated.',
          series:[ {key:'profits', label:'Real corporate profits, % change at annual rate'} ]
        },
        {
          key:'gdp-components', canvas:'cGdpComponents',
          title:'Components of GDP — Contributions to % Change',
          subtitle:'Stacked bars sum to headline GDP growth; line shows total',
          source:'Source: U.S. Bureau of Economic Analysis — contributions of PCE, investment, net exports, government to real GDP growth.',
          series:[
            {key:'pce',         label:'Personal consumption (PCE)'},
            {key:'investment',  label:'Private investment'},
            {key:'net_exports', label:'Net exports'},
            {key:'government',  label:'Government'}
          ]
        },
        {
          key:'gdp-ai-contrib', canvas:'cGdpAiContrib',
          title:'AI-Related Investment vs. Consumer Spending — Contributions to GDP Growth',
          subtitle:'Percentage points of real GDP growth at an annual rate; information processing equipment + software vs. personal consumption',
          source:'Source: U.S. Bureau of Economic Analysis, NIPA Table 1.5.2, via FRED — Y034RY2Q224SBEA, B985RY2Q224SBEA, DPCERY2Q224SBEA, DSERRY2Q224SBEA. BEA publishes no data-center line, so data-center structures are not included.',
          series:[
            {key:'info_equipment', label:'Information processing equipment'},
            {key:'software',       label:'Software'},
            {key:'pce',            label:'Consumer spending (PCE)'},
            {key:'pce_services',   label:'Consumer spending: services only'}
          ]
        },
        {
          key:'gdp-productivity', canvas:'cGdpProductivity',
          title:'Productivity — Output per Hour',
          subtitle:'Non-farm business and manufacturing; % change at annual rate',
          source:'Source: U.S. Bureau of Labor Statistics — labor productivity (output per hour).',
          series:[
            {key:'nfb', label:'Non-farm business'},
            {key:'mfg', label:'Manufacturing'}
          ]
        },
        {
          key:'gdp-vs-gdi', canvas:'cGdpVsGdi',
          title:'GDP vs GDI — Year-over-Year % Change',
          subtitle:'Real GDP vs real GDI; gap is the statistical discrepancy',
          source:'Source: U.S. Bureau of Economic Analysis — real GDP and real GDI.',
          series:[
            {key:'gdp_yoy', label:'Real GDP YoY %'},
            {key:'gdi_yoy', label:'Real GDI YoY %'}
          ]
        }
      ]
    },
    {
      topic: 'gdp-leading',
      label: 'Leading Indicators',
      embed: '/gdp/leading-indicators/embed/',
      data:  '/data/leading.json',
      module:'leading',
      charts: [
        {
          key:'lei-level', canvas:'cLeiLevel',
          title:'Index of Leading Economic Indicators',
          subtitle:'Conference Board LEI — index level, 2016 = 100, seasonally adjusted',
          source:'Source: The Conference Board — Composite Index of Leading Indicators (2016=100, SA). Shaded bands: NBER recessions.',
          series:[]
        },
        {
          key:'lei-tri-index', canvas:'cTriIndex',
          title:'Leading, Coincident & Lagging Indexes',
          subtitle:'The three composite business-cycle indexes — 2016 = 100, SA. Leading turns first; lagging turns last.',
          source:'Source: The Conference Board — Composite Indexes of Leading, Coincident & Lagging Indicators (2016=100, SA). Shaded bands: NBER recessions.',
          series:[
            {key:'leading',    label:'Leading'},
            {key:'coincident', label:'Coincident'},
            {key:'lagging',    label:'Lagging'}
          ]
        },
        {
          key:'lei-growth', canvas:'cLeiGrowth',
          title:'LEI — Six-Month Growth Rate',
          subtitle:'Annualized % change over the prior six months — the classic recession signal',
          source:'Source: The Conference Board — ((LEI₍t₎ / LEI₍t-6₎)² − 1) × 100. Shaded bands: NBER recessions.',
          series:[]
        },
        {
          key:'lei-mom', canvas:'cLeiMom',
          title:'LEI — Month-over-Month Change',
          subtitle:'% change from the prior month, SA',
          source:'Source: The Conference Board — Composite Index of Leading Indicators, monthly % change.',
          series:[]
        },
        {
          key:'lei-components', canvas:'cLeiComponents',
          title:'LEI Components — Standardized 6-Month Change',
          subtitle:"Each component's own 6-month swing, standardized (z-score), sign-oriented so positive = supportive of growth. A contribution proxy — toggle series in the legend.",
          source:'Sources: FRED (weekly hours, jobless claims, consumer- & capital-goods orders, building permits, 10yr–fed funds spread, consumer expectations), in-house (ISM new orders, S&P 500), and The Conference Board (Leading Credit Index). Standardization is in-house; not the Conference Board\'s official weighted contributions.',
          series:[
            {key:'awhman',   label:'Avg weekly hours (mfg)', off:true},
            {key:'claims',   label:'Initial jobless claims (inv.)'},
            {key:'cons_ord', label:'Consumer-goods orders', off:true},
            {key:'ism_no',   label:'ISM new orders', off:true},
            {key:'cap_ord',  label:'Capital-goods orders', off:true},
            {key:'permits',  label:'Building permits'},
            {key:'sp500',    label:'S&P 500'},
            {key:'lci',      label:'Leading Credit Index (inv.)', off:true},
            {key:'spread',   label:'Yield spread (10y–FFR)'},
            {key:'cons_exp', label:'Consumer expectations', off:true}
          ]
        }
      ]
    },
    {
      topic: 'energy-oil-gas',
      label: 'Energy · Oil & Gas',
      embed: '/energy/oil-gas/embed/',
      data:  '/data/energy.json',
      module:'oil_gas',
      charts: [
        {
          key:'oil-prod-rigs', canvas:'cEnProdRigs',
          title:'U.S. Crude Oil Production & Active Oil Rigs',
          subtitle:'Weekly field production, thousand barrels/day (left) vs. Baker Hughes oil-directed rotary rigs (right)',
          source:'Source: EIA Weekly Petroleum Status Report (WCRFPUS2); Baker Hughes North America Rig Count (weekly from 2024, EIA monthly before).',
          series:[
            {key:'production', label:'Crude production (left)'},
            {key:'rigs',       label:'Active oil rigs (right)'}
          ]
        },
        {
          key:'oil-fuel-prices', canvas:'cEnPrices',
          title:'Oil & Fuel Prices',
          subtitle:'Brent crude, $/barrel (left) vs. U.S. retail regular gasoline and diesel, $/gallon (right)',
          source:'Source: EIA via FRED (DCOILBRENTEU); EIA weekly retail prices (EMM_EPMR_PTE_NUS_DPG, EMD_EPD2D_PTE_NUS_DPG).',
          series:[
            {key:'brent',    label:'Brent crude (left)'},
            {key:'gasoline', label:'Regular gasoline (right)'},
            {key:'diesel',   label:'Diesel (right)'}
          ]
        },
        {
          key:'spr-history', canvas:'cEnSpr',
          title:'Strategic Petroleum Reserve',
          subtitle:'Crude oil stocks in the SPR, thousand barrels, monthly since 1977 — gray bands are NBER recessions',
          source:'Source: EIA Petroleum Supply Monthly (MCSSTUS1). Full history — not affected by the range setting.',
          series:[]
        },
        {
          key:'spr-vs-oil', canvas:'cEnSprPrice',
          title:'SPR Stocks vs. the Price of Oil',
          subtitle:'SPR crude stocks, thousand barrels (left) vs. WTI spot, monthly average $/barrel (right)',
          source:'Source: EIA (MCSSTUS1); EIA via FRED (DCOILWTICO), averaged by month.',
          series:[
            {key:'spr', label:'SPR stocks (left)'},
            {key:'wti', label:'WTI monthly avg (right)'}
          ]
        },
        {
          key:'crude-stocks', canvas:'cEnCrudeStocks',
          title:'Commercial Crude Inventories vs. 5-Year Range',
          subtitle:'Weekly crude stocks excluding the SPR, thousand barrels, against the prior five years\' min–max band and average',
          source:'Source: EIA Weekly Petroleum Status Report (WCESTUS1); band computed from the same week in each of the prior five years.',
          series:[]
        },
        {
          key:'net-petroleum-exports', canvas:'cEnNetExports',
          title:'U.S. Net Petroleum Exports',
          subtitle:'Net exports of crude oil + refined products and of crude alone, thousand barrels/day — above zero the U.S. is a net exporter',
          source:'Source: EIA Weekly Petroleum Status Report (WTTNTUS2, WCREXUS2, WCRIMUS2), sign flipped so exports are positive; 4-week average.',
          series:[
            {key:'total', label:'Crude + products, net exports'},
            {key:'crude', label:'Crude oil only, net exports'}
          ]
        },
        {
          key:'refinery-util', canvas:'cEnRefinery',
          title:'Refinery Utilization',
          subtitle:'Percent of operable refining capacity in use, weekly — seasonal dips are spring/fall maintenance turnarounds',
          source:'Source: EIA Weekly Petroleum Status Report (WPULEUS3).',
          series:[
            {key:'util', label:'Refinery utilization'}
          ]
        },
        {
          key:'product-stocks', canvas:'cEnProductStocks',
          title:'Gasoline & Distillate Stocks',
          subtitle:'Weekly inventories of total gasoline and distillate fuel oil (diesel, heating oil), thousand barrels',
          source:'Source: EIA Weekly Petroleum Status Report (WGTSTUS1, WDISTUS1).',
          series:[
            {key:'gasoline',   label:'Total gasoline stocks'},
            {key:'distillate', label:'Distillate fuel oil stocks'}
          ]
        }
      ]
    },
    {
      topic: 'energy-gas-electricity',
      label: 'Energy · Gas & Electricity',
      embed: '/energy/gas-electricity/embed/',
      data:  '/data/energy_power.json',
      module:'gas_electricity',
      charts: [
        {
          key:'gen-cpi', canvas:'cEnGenCpi',
          title:'Total Electricity Net Generation',
          subtitle:'Electric power sector, 12-month moving average, million kWh (left) vs. CPI electricity index, 1982-84=100 (right)',
          source:'Source: EIA Electric Power Monthly (sector 98, all fuels); BLS CPI electricity via FRED (CUSR0000SEHF01). Red line marks the launch of ChatGPT.',
          series:[
            {key:'generation', label:'Net generation, 12-mo avg (left)'},
            {key:'cpi',        label:'CPI: electricity (right)'}
          ]
        },
        {
          key:'power-sales', canvas:'cEnRetailSales',
          title:'Who Is Using the Power — Retail Sales by Sector',
          subtitle:'12-month moving average of monthly electricity sales, million kWh — commercial is where data centers land',
          source:'Source: EIA Electric Power Monthly, retail sales by sector (stateid US). Red line marks the launch of ChatGPT.',
          series:[
            {key:'res', label:'Residential'},
            {key:'com', label:'Commercial (incl. data centers)'},
            {key:'ind', label:'Industrial'}
          ]
        },
        {
          key:'data-centers', canvas:'cEnDataCenter',
          title:'Data Center Construction Spending',
          subtitle:'Private construction put in place, seasonally adjusted annual rate, $ billions (left) vs. electric power construction (right)',
          source:'Source: U.S. Census Bureau, Construction Spending (C30) — "Data center" and "Electric" detail; data-center detail begins Jan 2014. Red line marks the launch of ChatGPT.',
          series:[
            {key:'datacenter', label:'Data center construction (left)'},
            {key:'electric',   label:'Electric power construction (right)'}
          ]
        },
        {
          key:'hyperscaler-capex', canvas:'cEnHyperscaler',
          title:'Hyperscaler Capital Spending — Actual and Projected',
          subtitle:'Calendar-year cash capex, $ billions · 2026 = Jan–Sep actual + Q4 guidance · 2027–28 = analyst range',
          source:'Source: company 10-K and 10-Q filings (SEC XBRL), purchases of property and equipment, excl. finance leases; Microsoft converted to calendar years. 2026 Q4 from company guidance. 2027–28 range: UBS, Wall Street consensus, S&P Global Ratings, Goldman Sachs (growth rates; scopes differ). Hand-updated.',
          series:[
            {key:'amazon',     label:'Amazon'},
            {key:'alphabet',   label:'Alphabet'},
            {key:'meta',       label:'Meta'},
            {key:'microsoft',  label:'Microsoft'},
            {key:'proj_low',   label:'Projection: low end'},
            {key:'proj_range', label:'Projection: range to high end'}
          ]
        },
        {
          key:'gen-mix', canvas:'cEnGenMix',
          title:'Generation Mix',
          subtitle:'Share of electric-power-sector generation over the trailing 12 months, percent',
          source:'Source: EIA Electric Power Monthly — natural gas, coal, nuclear, wind, utility-scale solar, conventional hydro; "other" is the remainder.',
          series:[]
        },
        {
          key:'power-prices', canvas:'cEnRetailPrice',
          title:'Retail Electricity Prices by Sector',
          subtitle:'Average price, cents per kWh, 12-month moving average',
          source:'Source: EIA Electric Power Monthly, average retail price by sector.',
          series:[
            {key:'res', label:'Residential'},
            {key:'com', label:'Commercial'},
            {key:'ind', label:'Industrial'}
          ]
        },
        {
          key:'henry-hub', canvas:'cEnHenryHub',
          title:'Henry Hub Natural Gas Spot Price',
          subtitle:'$ per MMBtu, daily — the fuel behind roughly 40% of U.S. generation',
          source:'Source: EIA via FRED (DHHNGSP).',
          series:[]
        },
        {
          key:'gas-storage', canvas:'cEnGasStorage',
          title:'Natural Gas in Storage vs. 5-Year Range',
          subtitle:'Working gas in underground storage, Lower 48, Bcf, weekly, against the prior five years\' min–max band and average',
          source:'Source: EIA Weekly Natural Gas Storage Report (NW2_EPG0_SWO_R48_BCF).',
          series:[]
        },
        {
          key:'gas-prod-lng', canvas:'cEnGasProdLng',
          title:'Dry Gas Production & LNG Exports',
          subtitle:'Billion cubic feet per day, monthly — dry production (left) and liquefied natural gas exports (right)',
          source:'Source: EIA Natural Gas Monthly (N9070US2, N9133US2), monthly volumes divided by days in month.',
          series:[
            {key:'production', label:'Dry gas production (left)'},
            {key:'lng',        label:'LNG exports (right)'}
          ]
        }
      ]
    },
    {
      topic: 'ga-counties',
      label: 'Georgia Counties',
      embed: '/counties/embed/',
      data:  '/data/counties/<fips>.json',   // (informational — set per county)
      module:'county',
      county: true,   // parameterized group: charts take a ?county=<fips> param
      charts: [
        {
          key:'cty-ur', canvas:'cCtyUr',
          title:'Unemployment Rate',
          subtitle:'Monthly, not seasonally adjusted — county vs. Georgia vs. U.S.',
          source:'Source: U.S. Bureau of Labor Statistics — Local Area Unemployment Statistics; CPS (U.S., NSA).',
          series:[
            {key:'county', label:'County'},
            {key:'ga',     label:'Georgia'},
            {key:'us',     label:'United States'}
          ]
        },
        {
          key:'cty-emp', canvas:'cCtyEmp',
          title:'Employment & Labor Force',
          subtitle:'Employed residents and civilian labor force, monthly, NSA',
          source:'Source: U.S. Bureau of Labor Statistics — Local Area Unemployment Statistics.',
          series:[
            {key:'emp', label:'Employment'},
            {key:'lf',  label:'Labor force'}
          ]
        },
        {
          key:'cty-sector-emp', canvas:'cCtySectorEmp',
          title:'Employment by Industry',
          subtitle:'Annual average covered employment by sector, latest year',
          source:'Source: U.S. Bureau of Labor Statistics — Quarterly Census of Employment and Wages (private sectors + total government).',
          series:[
            {key:'emp', label:'Employment (latest annual avg)'}
          ]
        },
        {
          key:'cty-sector-wage', canvas:'cCtySectorWage',
          title:'Average Weekly Wage by Industry',
          subtitle:'Annual average weekly wage by private sector, latest year',
          source:'Source: U.S. Bureau of Labor Statistics — Quarterly Census of Employment and Wages.',
          series:[
            {key:'wage', label:'Avg weekly wage (latest annual avg)'}
          ]
        },
        {
          key:'cty-wage', canvas:'cCtyWage',
          title:'Average Weekly Wage Trend',
          subtitle:'Annual average weekly wage, all covered employment — county vs. Georgia vs. U.S.',
          source:'Source: U.S. Bureau of Labor Statistics — Quarterly Census of Employment and Wages.',
          series:[
            {key:'county', label:'County'},
            {key:'ga',     label:'Georgia'},
            {key:'us',     label:'United States'}
          ]
        },
        {
          key:'cty-pop', canvas:'cCtyPop',
          title:'Population',
          subtitle:'Annual estimates (level, left) and growth rate (right)',
          source:'Source: U.S. Census Bureau — Population Estimates Program (intercensal + vintage estimates).',
          series:[
            {key:'pop', label:'Population'},
            {key:'yoy', label:'Growth % (right)'}
          ]
        },
        {
          key:'cty-pop-comp', canvas:'cCtyPopComp',
          title:'Components of Population Change',
          subtitle:'Annual natural change (births − deaths) and net migration',
          source:'Source: U.S. Census Bureau — Population Estimates Program, components of change.',
          series:[
            {key:'natural', label:'Natural change'},
            {key:'netmig',  label:'Net migration'}
          ]
        },
        {
          key:'cty-income', canvas:'cCtyIncome',
          title:'Per-Capita Personal Income',
          subtitle:'Annual, current dollars — county vs. Georgia vs. U.S.',
          source:'Source: U.S. Bureau of Economic Analysis via FRED — per-capita personal income.',
          series:[
            {key:'county', label:'County'},
            {key:'ga',     label:'Georgia'},
            {key:'us',     label:'United States'}
          ]
        },
        {
          key:'cty-home-value', canvas:'cCtyHomeValue',
          title:'Home Value vs. Income — the 30% Rule',
          subtitle:'Median home value vs. the price affordable at 30% of median household income; income on the right axis',
          source:'Source: Census ACS 5-yr (B25077 value, B19013 income); Freddie Mac 30-yr rate. Affordable price = P&I on a 30-yr loan, 20% down, at that year\'s average rate — taxes/insurance excluded.',
          series:[
            {key:'home',   label:'Median home value'},
            {key:'afford', label:'Affordable @ 30% of income'},
            {key:'income', label:'Median HH income (right)'}
          ]
        },
        {
          key:'cty-rent', canvas:'cCtyRent',
          title:'Gross Rent vs. the 30% Rule',
          subtitle:'Median gross rent vs. rent affordable at 30% of median household income; median rent burden on the right axis',
          source:'Source: Census ACS 5-yr — B25064 (median gross rent), B19013 (income), B25071 (median rent as % of household income). Affordable rent = 30% of median household income / 12.',
          series:[
            {key:'rent',   label:'Median gross rent'},
            {key:'afford', label:'Affordable @ 30% of income'},
            {key:'burden', label:'Rent burden % (right)'}
          ]
        },
        {
          key:'cty-permits', canvas:'cCtyPermits',
          title:'Residential Building Permits',
          subtitle:'Housing units authorized per year — single-family vs. multi-family (2+ units), stacked',
          source:'Source: U.S. Census Bureau — Building Permits Survey, annual county totals by structure type.',
          series:[
            {key:'sf', label:'Single-family (1 unit)'},
            {key:'mf', label:'Multi-family (2+ units)'}
          ]
        }
      ]
    }
    // Add more groups here as their embed pages ship (consumer, surveys, …).
  ],

  // ---- Georgia counties (FIPS + name) for the ga-counties group's county
  // picker. Used by /counties/, the deck studio and the PowerTools pane.
  counties: [
    {fips:'13001',name:'Appling'},{fips:'13003',name:'Atkinson'},{fips:'13005',name:'Bacon'},
    {fips:'13007',name:'Baker'},{fips:'13009',name:'Baldwin'},{fips:'13011',name:'Banks'},
    {fips:'13013',name:'Barrow'},{fips:'13015',name:'Bartow'},{fips:'13017',name:'Ben Hill'},
    {fips:'13019',name:'Berrien'},{fips:'13021',name:'Bibb'},{fips:'13023',name:'Bleckley'},
    {fips:'13025',name:'Brantley'},{fips:'13027',name:'Brooks'},{fips:'13029',name:'Bryan'},
    {fips:'13031',name:'Bulloch'},{fips:'13033',name:'Burke'},{fips:'13035',name:'Butts'},
    {fips:'13037',name:'Calhoun'},{fips:'13039',name:'Camden'},{fips:'13043',name:'Candler'},
    {fips:'13045',name:'Carroll'},{fips:'13047',name:'Catoosa'},{fips:'13049',name:'Charlton'},
    {fips:'13051',name:'Chatham'},{fips:'13053',name:'Chattahoochee'},{fips:'13055',name:'Chattooga'},
    {fips:'13057',name:'Cherokee'},{fips:'13059',name:'Clarke'},{fips:'13061',name:'Clay'},
    {fips:'13063',name:'Clayton'},{fips:'13065',name:'Clinch'},{fips:'13067',name:'Cobb'},
    {fips:'13069',name:'Coffee'},{fips:'13071',name:'Colquitt'},{fips:'13073',name:'Columbia'},
    {fips:'13075',name:'Cook'},{fips:'13077',name:'Coweta'},{fips:'13079',name:'Crawford'},
    {fips:'13081',name:'Crisp'},{fips:'13083',name:'Dade'},{fips:'13085',name:'Dawson'},
    {fips:'13087',name:'Decatur'},{fips:'13089',name:'DeKalb'},{fips:'13091',name:'Dodge'},
    {fips:'13093',name:'Dooly'},{fips:'13095',name:'Dougherty'},{fips:'13097',name:'Douglas'},
    {fips:'13099',name:'Early'},{fips:'13101',name:'Echols'},{fips:'13103',name:'Effingham'},
    {fips:'13105',name:'Elbert'},{fips:'13107',name:'Emanuel'},{fips:'13109',name:'Evans'},
    {fips:'13111',name:'Fannin'},{fips:'13113',name:'Fayette'},{fips:'13115',name:'Floyd'},
    {fips:'13117',name:'Forsyth'},{fips:'13119',name:'Franklin'},{fips:'13121',name:'Fulton'},
    {fips:'13123',name:'Gilmer'},{fips:'13125',name:'Glascock'},{fips:'13127',name:'Glynn'},
    {fips:'13129',name:'Gordon'},{fips:'13131',name:'Grady'},{fips:'13133',name:'Greene'},
    {fips:'13135',name:'Gwinnett'},{fips:'13137',name:'Habersham'},{fips:'13139',name:'Hall'},
    {fips:'13141',name:'Hancock'},{fips:'13143',name:'Haralson'},{fips:'13145',name:'Harris'},
    {fips:'13147',name:'Hart'},{fips:'13149',name:'Heard'},{fips:'13151',name:'Henry'},
    {fips:'13153',name:'Houston'},{fips:'13155',name:'Irwin'},{fips:'13157',name:'Jackson'},
    {fips:'13159',name:'Jasper'},{fips:'13161',name:'Jeff Davis'},{fips:'13163',name:'Jefferson'},
    {fips:'13165',name:'Jenkins'},{fips:'13167',name:'Johnson'},{fips:'13169',name:'Jones'},
    {fips:'13171',name:'Lamar'},{fips:'13173',name:'Lanier'},{fips:'13175',name:'Laurens'},
    {fips:'13177',name:'Lee'},{fips:'13179',name:'Liberty'},{fips:'13181',name:'Lincoln'},
    {fips:'13183',name:'Long'},{fips:'13185',name:'Lowndes'},{fips:'13187',name:'Lumpkin'},
    {fips:'13189',name:'McDuffie'},{fips:'13191',name:'McIntosh'},{fips:'13193',name:'Macon'},
    {fips:'13195',name:'Madison'},{fips:'13197',name:'Marion'},{fips:'13199',name:'Meriwether'},
    {fips:'13201',name:'Miller'},{fips:'13205',name:'Mitchell'},{fips:'13207',name:'Monroe'},
    {fips:'13209',name:'Montgomery'},{fips:'13211',name:'Morgan'},{fips:'13213',name:'Murray'},
    {fips:'13215',name:'Muscogee'},{fips:'13217',name:'Newton'},{fips:'13219',name:'Oconee'},
    {fips:'13221',name:'Oglethorpe'},{fips:'13223',name:'Paulding'},{fips:'13225',name:'Peach'},
    {fips:'13227',name:'Pickens'},{fips:'13229',name:'Pierce'},{fips:'13231',name:'Pike'},
    {fips:'13233',name:'Polk'},{fips:'13235',name:'Pulaski'},{fips:'13237',name:'Putnam'},
    {fips:'13239',name:'Quitman'},{fips:'13241',name:'Rabun'},{fips:'13243',name:'Randolph'},
    {fips:'13245',name:'Richmond'},{fips:'13247',name:'Rockdale'},{fips:'13249',name:'Schley'},
    {fips:'13251',name:'Screven'},{fips:'13253',name:'Seminole'},{fips:'13255',name:'Spalding'},
    {fips:'13257',name:'Stephens'},{fips:'13259',name:'Stewart'},{fips:'13261',name:'Sumter'},
    {fips:'13263',name:'Talbot'},{fips:'13265',name:'Taliaferro'},{fips:'13267',name:'Tattnall'},
    {fips:'13269',name:'Taylor'},{fips:'13271',name:'Telfair'},{fips:'13273',name:'Terrell'},
    {fips:'13275',name:'Thomas'},{fips:'13277',name:'Tift'},{fips:'13279',name:'Toombs'},
    {fips:'13281',name:'Towns'},{fips:'13283',name:'Treutlen'},{fips:'13285',name:'Troup'},
    {fips:'13287',name:'Turner'},{fips:'13289',name:'Twiggs'},{fips:'13291',name:'Union'},
    {fips:'13293',name:'Upson'},{fips:'13295',name:'Walker'},{fips:'13297',name:'Walton'},
    {fips:'13299',name:'Ware'},{fips:'13301',name:'Warren'},{fips:'13303',name:'Washington'},
    {fips:'13305',name:'Wayne'},{fips:'13307',name:'Webster'},{fips:'13309',name:'Wheeler'},
    {fips:'13311',name:'White'},{fips:'13313',name:'Whitfield'},{fips:'13315',name:'Wilcox'},
    {fips:'13317',name:'Wilkes'},{fips:'13319',name:'Wilkinson'},{fips:'13321',name:'Worth'}
  ],

  // ---- helpers shared by the embed page + control panel ----
  ranges: ['6m','12m','5y','10y','20y','max'],

  findChart: function (chartKey) {
    for (var g = 0; g < this.groups.length; g++) {
      var grp = this.groups[g];
      for (var c = 0; c < grp.charts.length; c++) {
        if (grp.charts[c].key === chartKey) return { group: grp, chart: grp.charts[c] };
      }
    }
    return null;
  }
};
