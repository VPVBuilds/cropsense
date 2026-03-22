"use strict";
/**
 * CropSense DSS v3.1
 * ──────────────────────────────────────────────────────────────────
 *  KEY IMPROVEMENTS:
 *  ✅ Model trained ONCE → saved to model_cache.json
 *  ✅ Every restart after first → loads in < 1 second
 *  ✅ No Supabase dependency — clean in-memory storage
 *  ✅ Hybrid ML + India domain rules
 *  ✅ To force retrain: delete model_cache.json then restart
 * ──────────────────────────────────────────────────────────────────
 */

const express             = require("express");
const cors                = require("cors");
const path                = require("path");
const { RandomForest }    = require("./ml");
const { generateDataset } = require("./dataset");

const app = express();
app.use(express.json());
app.use(cors({ origin:["http://localhost:5173","http://localhost:3000","http://127.0.0.1:5173"] }));

const MODEL_CACHE = path.join(__dirname, "model_cache.json");

// ═══════════════════════════════════════════════════════════════════
//  INDIA CROP KNOWLEDGE BASE
// ═══════════════════════════════════════════════════════════════════

const CROP_RULES = {
  rice:       { min_rain:900,  max_rain:2500, min_temp:18, max_temp:38, min_hum:60, ph_range:[5.0,8.0], drought_tolerant:false },
  wheat:      { min_rain:300,  max_rain:1100, min_temp:10, max_temp:30, min_hum:35, ph_range:[5.5,8.5], drought_tolerant:false },
  maize:      { min_rain:500,  max_rain:1500, min_temp:15, max_temp:38, min_hum:40, ph_range:[5.5,8.0], drought_tolerant:false },
  bajra:      { min_rain:200,  max_rain:900,  min_temp:22, max_temp:40, min_hum:20, ph_range:[5.5,8.5], drought_tolerant:true  },
  jowar:      { min_rain:250,  max_rain:1000, min_temp:22, max_temp:40, min_hum:25, ph_range:[5.5,8.5], drought_tolerant:true  },
  sugarcane:  { min_rain:900,  max_rain:2500, min_temp:21, max_temp:38, min_hum:60, ph_range:[6.0,8.0], drought_tolerant:false },
  chickpea:   { min_rain:350,  max_rain:900,  min_temp:14, max_temp:35, min_hum:30, ph_range:[5.5,9.0], drought_tolerant:true  },
  pigeonpeas: { min_rain:600,  max_rain:1500, min_temp:18, max_temp:38, min_hum:40, ph_range:[5.0,8.5], drought_tolerant:true  },
  mungbean:   { min_rain:400,  max_rain:1200, min_temp:20, max_temp:40, min_hum:40, ph_range:[6.0,8.0], drought_tolerant:true  },
  blackgram:  { min_rain:400,  max_rain:1200, min_temp:20, max_temp:40, min_hum:40, ph_range:[5.5,8.0], drought_tolerant:true  },
  lentil:     { min_rain:300,  max_rain:700,  min_temp:10, max_temp:28, min_hum:30, ph_range:[5.5,8.0], drought_tolerant:false },
  mothbeans:  { min_rain:150,  max_rain:600,  min_temp:25, max_temp:42, min_hum:15, ph_range:[6.0,8.5], drought_tolerant:true  },
  soybean:    { min_rain:600,  max_rain:1200, min_temp:18, max_temp:35, min_hum:50, ph_range:[5.5,7.5], drought_tolerant:false },
  groundnut:  { min_rain:400,  max_rain:1200, min_temp:20, max_temp:38, min_hum:35, ph_range:[5.5,8.0], drought_tolerant:true  },
  mustard:    { min_rain:250,  max_rain:700,  min_temp:10, max_temp:28, min_hum:30, ph_range:[5.5,8.0], drought_tolerant:false },
  cotton:     { min_rain:500,  max_rain:1200, min_temp:20, max_temp:40, min_hum:40, ph_range:[5.5,8.5], drought_tolerant:false },
  banana:     { min_rain:900,  max_rain:2200, min_temp:22, max_temp:38, min_hum:65, ph_range:[5.5,7.5], drought_tolerant:false },
  mango:      { min_rain:600,  max_rain:2000, min_temp:22, max_temp:42, min_hum:40, ph_range:[5.5,7.5], drought_tolerant:false },
  pomegranate:{ min_rain:300,  max_rain:900,  min_temp:18, max_temp:42, min_hum:25, ph_range:[5.5,8.0], drought_tolerant:true  },
  grapes:     { min_rain:400,  max_rain:900,  min_temp:15, max_temp:38, min_hum:40, ph_range:[6.0,8.5], drought_tolerant:false },
  papaya:     { min_rain:700,  max_rain:2000, min_temp:22, max_temp:40, min_hum:55, ph_range:[5.5,7.5], drought_tolerant:false },
  coconut:    { min_rain:1100, max_rain:3000, min_temp:22, max_temp:38, min_hum:70, ph_range:[5.0,8.0], drought_tolerant:false },
  orange:     { min_rain:500,  max_rain:1200, min_temp:15, max_temp:38, min_hum:40, ph_range:[5.5,7.5], drought_tolerant:false },
  watermelon: { min_rain:300,  max_rain:1000, min_temp:22, max_temp:40, min_hum:35, ph_range:[5.5,7.5], drought_tolerant:true  },
  onion:      { min_rain:350,  max_rain:900,  min_temp:15, max_temp:35, min_hum:35, ph_range:[6.0,8.0], drought_tolerant:false },
  turmeric:   { min_rain:900,  max_rain:2200, min_temp:20, max_temp:38, min_hum:65, ph_range:[5.5,7.5], drought_tolerant:false },
};

const CROP_MARKET = {
  rice:       { yield:22,  price_min:2000, price_max:2500, price:2200, season:"Kharif (Jun–Nov)",  water:"High",     duration:"90–120 days"  },
  wheat:      { yield:20,  price_min:2000, price_max:2700, price:2275, season:"Rabi (Nov–Apr)",    water:"Medium",   duration:"100–120 days" },
  maize:      { yield:18,  price_min:1700, price_max:2200, price:1850, season:"Kharif/Rabi",       water:"Medium",   duration:"80–95 days"   },
  bajra:      { yield:12,  price_min:1500, price_max:2200, price:2000, season:"Kharif (Jun–Oct)",  water:"Low",      duration:"70–90 days"   },
  jowar:      { yield:14,  price_min:1700, price_max:2500, price:2200, season:"Kharif/Rabi",       water:"Low",      duration:"90–110 days"  },
  sugarcane:  { yield:350, price_min:280,  price_max:350,  price:310,  season:"Year-round",        water:"High",     duration:"10–12 months" },
  chickpea:   { yield:10,  price_min:4800, price_max:6500, price:5500, season:"Rabi (Oct–Mar)",    water:"Low",      duration:"90–110 days"  },
  pigeonpeas: { yield:8,   price_min:5500, price_max:7500, price:6500, season:"Kharif (Jun–Oct)",  water:"Low",      duration:"120–180 days" },
  mungbean:   { yield:6,   price_min:6500, price_max:8500, price:7200, season:"Kharif/Zaid",       water:"Low",      duration:"60–75 days"   },
  blackgram:  { yield:6,   price_min:5500, price_max:8000, price:6800, season:"Kharif (Jun–Sep)",  water:"Low",      duration:"70–90 days"   },
  lentil:     { yield:7,   price_min:5000, price_max:7000, price:5800, season:"Rabi (Oct–Mar)",    water:"Low",      duration:"90–120 days"  },
  mothbeans:  { yield:5,   price_min:4500, price_max:6500, price:5500, season:"Kharif (Jul–Sep)",  water:"Very Low", duration:"60–90 days"   },
  soybean:    { yield:14,  price_min:3500, price_max:5000, price:4200, season:"Kharif (Jun–Oct)",  water:"Medium",   duration:"90–100 days"  },
  groundnut:  { yield:15,  price_min:4500, price_max:6500, price:5500, season:"Kharif (Jun–Oct)",  water:"Low-Med",  duration:"90–120 days"  },
  mustard:    { yield:12,  price_min:4200, price_max:6000, price:5000, season:"Rabi (Oct–Feb)",    water:"Low",      duration:"100–120 days" },
  cotton:     { yield:12,  price_min:6000, price_max:9000, price:7500, season:"Kharif (Apr–Nov)",  water:"Medium",   duration:"150–180 days" },
  banana:     { yield:120, price_min:1200, price_max:2000, price:1500, season:"Year-round",        water:"High",     duration:"12–14 months" },
  mango:      { yield:50,  price_min:2500, price_max:6000, price:4000, season:"Summer (Apr–Jun)",  water:"Medium",   duration:"Perennial"    },
  pomegranate:{ yield:40,  price_min:4000, price_max:9000, price:6000, season:"Perennial",         water:"Low",      duration:"2–3 years"    },
  grapes:     { yield:60,  price_min:3500, price_max:8000, price:5500, season:"Winter (Nov–Mar)",  water:"Medium",   duration:"Perennial"    },
  papaya:     { yield:100, price_min:800,  price_max:1800, price:1200, season:"Year-round",        water:"Medium",   duration:"10–12 months" },
  coconut:    { yield:50,  price_min:2000, price_max:3500, price:2500, season:"Year-round",        water:"Medium",   duration:"Perennial"    },
  orange:     { yield:50,  price_min:2500, price_max:5000, price:3500, season:"Winter (Nov–Jan)",  water:"Medium",   duration:"Perennial"    },
  watermelon: { yield:80,  price_min:400,  price_max:1200, price:800,  season:"Summer (Mar–Jun)",  water:"Low-Med",  duration:"70–90 days"   },
  onion:      { yield:80,  price_min:500,  price_max:3000, price:1200, season:"Rabi (Nov–Mar)",    water:"Medium",   duration:"90–120 days"  },
  turmeric:   { yield:20,  price_min:7000, price_max:15000,price:9000, season:"Kharif (Jul–Apr)",  water:"High",     duration:"9–10 months"  },
};

const CROP_TIPS = {
  rice:       ["Apply 120 kg/ha Urea in 3 splits: transplanting, tillering, panicle initiation.","Maintain 5–8 cm standing water during vegetative stage.","Use SRI method to save 40% water.","Drain 2 weeks before harvest for easy combine operation."],
  wheat:      ["Apply 120 kg/ha N + 60 kg/ha P. Split N: 50% basal + 50% at crown root stage.","Sow timely before 25 November for maximum yield (HD-2967, PBW-343).","Irrigate at CRI (21 days), tillering, jointing and milky grain stages.","Treat seeds with Carboxin 2g/kg to prevent loose smut."],
  maize:      ["Apply 150 kg/ha N in 3 splits: basal, knee-height, tasselling.","Sow hybrid varieties (DKC-9144, NK-6240) for 20–30% higher yield.","Control fall armyworm with Chlorantraniliprole 0.4 ml/litre.","Irrigate every 10–12 days; critical at silking and grain filling."],
  bajra:      ["Apply 80 kg/ha N + 40 kg/ha P. Half N as basal, rest at 30 days.","Requires only 2–3 irrigations — critical at flowering and grain filling.","Sow hybrid varieties (HHB-67, Rajshree) at onset of monsoon.","Treat seeds with Thiram 3 g/kg to prevent downy mildew."],
  jowar:      ["Apply 80 kg/ha N + 40 kg/ha P. Top-dress at 30 days with 40 kg/ha Urea.","Sow at 45×15 cm; preferred varieties CSH-16, SPH-1388.","Treat with Carboxin-Thiram for shoot fly and smut control.","Excellent dual-purpose crop — grain + fodder in one season."],
  sugarcane:  ["Apply 250 kg/ha N + 100 kg/ha P + 120 kg/ha K in multiple splits.","Trash mulching conserves moisture and suppresses weeds.","Use trench planting for better establishment and early growth.","Control early shoot borer with Chlorpyrifos granules @ 10 kg/ha."],
  chickpea:   ["Inoculate with Mesorhizobium @ 25 g/kg seed — fixes 80–100 kg N/ha.","Apply only 20 kg/ha starter N; excess reduces nodulation.","Spray Indoxacarb 0.3 ml/litre at 50% pod setting for pod borer.","Use desi varieties (JG-11, JAKI-9218) for local markets."],
  pigeonpeas: ["Apply DAP 100 kg/ha + MOP 50 kg/ha. Inoculate with Rhizobium.","Intercrop with soybean (1:2 ratio) for best land equivalent ratio.","Spray Indoxacarb for pod borer at budding stage.","ICPH-2671 hybrid gives 35–40 quintals/ha."],
  mungbean:   ["Apply 20 kg/ha N + 40 kg/ha P as basal dose only.","2–3 irrigations at branching, flowering, pod filling.","Harvest when 80% pods turn brown — multiple pickings increase yield 20%.","Treat with Thiram + Carbendazim 2+1 g/kg for seed-borne diseases."],
  blackgram:  ["Apply 20 kg/ha N + 40 kg/ha P. Inoculate with Rhizobium.","Manage Yellow Mosaic Virus — spray Imidacloprid 0.3 ml/litre at whitefly.","Harvest at 75% pod maturity to avoid shattering.","LBG-20, KU-96-3 are high-yielding recommended varieties."],
  lentil:     ["Apply 20 kg/ha N + 40 kg/ha P only. Use Rhizobium inoculant.","One pre-sowing irrigation if sowing in dry soil.","Harvest when lower pods turn yellow to avoid shattering.","Spray Mancozeb 2.5 g/litre for rust and Stemphylium blight control."],
  mothbeans:  ["Requires minimal inputs — apply DAP 50 kg/ha only.","Zero or 1 irrigation at pod filling is sufficient.","Harvest early morning to minimise shattering losses.","Excellent green manure: plough in green crop to add 40–60 kg N/ha."],
  soybean:    ["Apply 30 kg/ha N + 60 kg/ha P + 40 kg/ha K. Inoculate with Bradyrhizobium.","Sow at 45×5 cm at onset of monsoon (June 15 – July 15).","JS-335, NRC-7 are proven high-yielding varieties for central India.","Stem fly control: Thiamethoxam 70 WS @ 3 g/kg seed treatment."],
  groundnut:  ["Apply 20 kg/ha N + 60 kg/ha P + 30 kg/ha K + Gypsum 250 kg/ha.","Gypsum at peg penetration stage is critical for pod filling.","Spray Chlorothalonil 2 g/litre for tikka (leaf spot) disease.","TAG-24, GG-20 varieties recommended for Gujarat/Rajasthan dry regions."],
  mustard:    ["Apply 80 kg/ha N + 40 kg/ha P. Sow timely (October 1–20).","Apply Sulphur @ 40 kg/ha for quality oil and disease resistance.","Spray Oxydemeton methyl 0.025% at flowering for aphid control.","DRMR-150, Pusa Bold are high-yielding recommended varieties."],
  cotton:     ["Apply 120 kg/ha N + 60 kg/ha P + 60 kg/ha K in 3 splits.","Use Bt Cotton for bollworm management — reduces pesticide cost 50%.","Monitor with pheromone traps (1/acre) for pink bollworm.","Stop irrigation 3–4 weeks before picking for dry boll opening."],
  banana:     ["Apply 200 g N + 100 g P + 300 g K per plant every 2 months.","Desuck to maintain 1 mother + 1 sword sucker only.","Spray Bordeaux mixture 1% for Sigatoka leaf spot control.","G-9 (Cavendish) for export; Robusta for domestic fresh market."],
  mango:      ["Apply 1 kg N + 500 g P + 1 kg K per tree per year at full bearing.","Withhold irrigation Sept–Oct to induce panicle initiation.","Manage Mango Hopper with Imidacloprid 0.5 ml/litre before flowering.","Harvest at 75% maturity; cold storage extends shelf life significantly."],
  pomegranate:["Apply 625 g N + 250 g P + 250 g K per tree in 4 splits per year.","Give 2–3 stress irrigations (bahar treatment) for flower induction.","Drip irrigation at 45 litres/tree/day during fruiting.","Bhagwa variety commands premium price in domestic and export markets."],
  grapes:     ["Apply 180 g N + 180 g P + 180 g K per vine in multiple splits.","Thompson Seedless for export; Flame Seedless for domestic market.","Spray Metalaxyl+Mancozeb for downy mildew immediately after rain.","Gibberellin 30 ppm spray at fruit set improves berry size significantly."],
  papaya:     ["Apply 250 g N + 250 g P + 500 g K per plant in 4 splits.","Maintain 1 male per 10 female plants for pollination.","Control Papaya Ring Spot Virus — spray Mineral Oil 3% for aphid vectors.","Pusa Dwarf, CO-7 are best varieties for 10-month cropping cycle."],
  coconut:    ["Apply 1.3 kg Urea + 2 kg SSP + 2 kg MOP per palm per year.","Irrigate at 7-day intervals in summer; basin irrigation most efficient.","Pheromone traps @ 1/5 palms for rhinoceros beetle monitoring.","Tall variety (West Coast Tall) for yield; hybrid (Kalpa Shree) for precocity."],
  orange:     ["Apply 600 g N + 200 g P + 600 g K per tree in 3 splits.","Spray Zinc Sulphate 0.5% + Borax 0.1% for micronutrient deficiency.","Control citrus psylla with Imidacloprid 0.5 ml/litre.","Nagpur Mandarin is best variety for Vidarbha region."],
  watermelon: ["Apply 100 kg/ha N + 50 kg/ha P + 80 kg/ha K; drip irrigation preferred.","Plastic mulch + drip saves 60% water and suppresses weeds.","Harvest when ground spot turns yellow and tendril nearest fruit dries.","Sugar Baby/Arka Manik for sweetness (12+ Brix)."],
  onion:      ["Apply 100 kg/ha N + 50 kg/ha P + 50 kg/ha K; N in 2 splits.","Stop irrigation 10 days before harvest for neck fall and drying.","Spray Mancozeb 2.5 g/litre for purple blotch and blight.","Agrifound Light Red, N-2-4-1 are MSP-listed recommended varieties."],
  turmeric:   ["Apply 200 kg/ha N + 60 kg/ha P + 120 kg/ha K in 3 splits.","Plant rhizomes at 25×30 cm; mulch with green leaves @ 12 t/ha.","Apply Trichoderma @ 4 kg/ha for rhizome rot prevention.","BSR-1 (Salem), Pragati, Kedaram give 30–35 t/ha with good curcumin."],
};

const DEFAULT_TIPS = [
  "Get free soil testing at your nearest KVK (Krishi Vigyan Kendra).",
  "Use drip/sprinkler irrigation to save 30–50% water vs flood irrigation.",
  "Apply Rhizobium bio-fertiliser with pulses to reduce urea cost.",
  "Rotate crops each season to maintain soil health and break pest cycles.",
];

// ── Static prices (₹/quintal) ─────────────────────────────────────────────────
const STATIC_PRICES = Object.fromEntries(Object.entries(CROP_MARKET).map(([k,v])=>[k,v.price]));
const priceCache = {};
const PRICE_TTL  = 3600000;

async function fetchLivePrice(crop) {
  const now = Date.now();
  if (priceCache[crop] && (now-priceCache[crop].ts) < PRICE_TTL) return priceCache[crop].price;
  try {
    const AGMARK = { rice:"Rice", wheat:"Wheat", maize:"Maize", cotton:"Cotton",
      chickpea:"Gram(Chick Pea)", pigeonpeas:"Arhar(Tur/Red Gram)(Whole)",
      mungbean:"Moong(Green Gram)(Whole)", blackgram:"Urad(Black Gram)(Whole)",
      soybean:"Soyabean", groundnut:"Groundnut", mustard:"Mustard", onion:"Onion" };
    const commodity = AGMARK[crop];
    if (!commodity) throw new Error("no map");
    const fetch = require("node-fetch");
    const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=579b464db66ec23bdd000001cdd3946e44ce4aab56ef91a3f6dfdb79&format=json&filters[commodity]=${encodeURIComponent(commodity)}&limit=5&sort[arrival_date]=desc`;
    const json = await (await fetch(url,{timeout:4000})).json();
    const prices = (json.records||[]).map(r=>parseFloat(r.modal_price||0)).filter(p=>p>0);
    if (prices.length) {
      const avg = Math.round(prices.reduce((a,b)=>a+b,0)/prices.length);
      priceCache[crop] = {price:avg,ts:now,source:"live"}; return avg;
    }
  } catch(_) {}
  priceCache[crop] = {price:STATIC_PRICES[crop]||2000,ts:now,source:"static"};
  return STATIC_PRICES[crop]||2000;
}

// ═══════════════════════════════════════════════════════════════════
//  HYBRID ENGINE — ML + INDIA DOMAIN RULES
// ═══════════════════════════════════════════════════════════════════

function softRange(val, lo, hi, weight) {
  if (val >= lo && val <= hi) return weight;
  const margin = (hi-lo)*0.3;
  if (val < lo) return Math.max(0, weight*(1-(lo-val)/margin));
  return Math.max(0, weight*(1-(val-hi)/margin));
}

function hybridRecommend(mlProbs, n, p, k, temp, hum, ph, rain) {
  const scores = {};
  for (const [crop, mlProb] of Object.entries(mlProbs)) {
    const R = CROP_RULES[crop]; if (!R) continue;
    // Hard filters
    if (rain < R.min_rain*0.65)  { scores[crop]=0; continue; }
    if (rain > R.max_rain*1.35)  { scores[crop]=0; continue; }
    if (temp < R.min_temp-4)     { scores[crop]=0; continue; }
    if (temp > R.max_temp+4)     { scores[crop]=0; continue; }
    if (hum  < R.min_hum-15)     { scores[crop]=0; continue; }
    // Base ML score + climate match bonus
    let score = mlProb +
      (softRange(rain,R.min_rain,R.max_rain,0.20) +
       softRange(temp,R.min_temp,R.max_temp,0.15) +
       softRange(hum, R.min_hum, 100,        0.10) +
       softRange(ph,  R.ph_range[0],R.ph_range[1],0.10)) * 0.3;
    // Drought logic
    const dry = rain<700 || hum<50;
    if (dry  &&  R.drought_tolerant) score *= 1.35;
    if (dry  && !R.drought_tolerant && rain<500) score *= 0.60;
    if (rain<600 && R.min_rain>800)  score *= 0.30;
    if (hum<45   && R.min_hum>60)   score *= 0.40;
    // Temperature bonus near optimal
    if (Math.abs(temp-(R.min_temp+R.max_temp)/2) < 3) score *= 1.08;
    scores[crop] = Math.max(0, score);
  }
  const total = Object.values(scores).reduce((a,b)=>a+b,0)||1;
  return Object.entries(scores)
    .map(([crop,s])=>({crop, prob:s/total}))
    .sort((a,b)=>b.prob-a.prob)
    .filter(c=>c.prob>0);
}

// ═══════════════════════════════════════════════════════════════════
//  EXPLAINABLE AI
// ═══════════════════════════════════════════════════════════════════

function explain(crop, n, p, k, temp, hum, ph, rain) {
  const R = CROP_RULES[crop]; if (!R) return [];
  const ex = [];
  if (rain<700 && R.drought_tolerant)
    ex.push(`✅ Low rainfall (${rain} mm) favours drought-resistant crops — ${crop} is ideal.`);
  else if (rain>=R.min_rain && rain<=R.max_rain)
    ex.push(`✅ Rainfall (${rain} mm) is within ${crop}'s requirement (${R.min_rain}–${R.max_rain} mm).`);
  else if (rain<R.min_rain)
    ex.push(`⚠️ Rainfall (${rain} mm) is below ideal — plan ${Math.ceil((R.min_rain-rain)/40)} supplemental irrigations.`);
  else
    ex.push(`⚠️ High rainfall (${rain} mm) — ensure proper drainage to prevent waterlogging.`);
  if (temp>=R.min_temp && temp<=R.max_temp)
    ex.push(`✅ Temperature (${temp}°C) is ideal for ${crop} (${R.min_temp}–${R.max_temp}°C).`);
  else if (temp<R.min_temp)
    ex.push(`⚠️ Temperature (${temp}°C) below optimal — consider delayed sowing.`);
  else
    ex.push(`⚠️ High temperature (${temp}°C) — use mulching or shade nets.`);
  if (ph>=R.ph_range[0] && ph<=R.ph_range[1])
    ex.push(`✅ Soil pH (${ph}) is suitable for ${crop} (${R.ph_range[0]}–${R.ph_range[1]}).`);
  else if (ph<R.ph_range[0])
    ex.push(`⚠️ Acidic soil (pH ${ph}) — apply lime @ 1–2 t/ha to raise pH.`);
  else
    ex.push(`⚠️ Alkaline soil (pH ${ph}) — apply Gypsum or Sulphur @ 20–40 kg/ha.`);
  if (n<40) ex.push(`⚠️ Low Nitrogen (${n} kg/ha) — apply Urea @ ${Math.ceil((80-n)*2.17)} kg/ha before sowing.`);
  else      ex.push(`✅ Nitrogen (${n} kg/ha) is adequate for healthy growth.`);
  if (p<20) ex.push(`⚠️ Low Phosphorus (${p} kg/ha) — apply DAP @ ${Math.ceil((40-p)*2.17)} kg/ha as basal.`);
  if (k<20) ex.push(`⚠️ Low Potassium (${k} kg/ha) — apply MOP @ ${Math.ceil((40-k)*1.67)} kg/ha.`);
  return ex;
}

function analyseRisks(crop, n, p, k, temp, hum, ph, rain) {
  const R = CROP_RULES[crop];
  const risks = []; let s = 0;
  if      (n<30)  { risks.push(`🔴 Critical N deficiency (${n} kg/ha) — severe yield reduction expected.`); s+=3; }
  else if (n<60)  { risks.push(`🟡 Low Nitrogen (${n} kg/ha) — apply 80–100 kg/ha Urea.`); s+=1; }
  if      (n>180) { risks.push(`🟡 Excess Nitrogen — risk of lodging and pest pressure.`); s+=2; }
  if      (p<15)  { risks.push(`🔴 Critical Phosphorus deficiency — poor root development.`); s+=2; }
  else if (p<30)  { risks.push(`🟡 Low Phosphorus — apply DAP 100 kg/ha as basal.`); s+=1; }
  if      (k<15)  { risks.push(`🔴 Severe Potassium deficiency — weak stems, disease risk.`); s+=2; }
  else if (k<30)  { risks.push(`🟡 Low Potassium — apply MOP 50 kg/ha.`); s+=1; }
  if (R) {
    if      (ph<R.ph_range[0]-1) { risks.push(`🔴 Highly acidic (pH ${ph}) — apply 2 t/ha lime urgently.`); s+=3; }
    else if (ph<R.ph_range[0])   { risks.push(`🟡 Slightly acidic (pH ${ph}) — apply lime @ 1 t/ha.`); s+=1; }
    if      (ph>R.ph_range[1]+1) { risks.push(`🔴 Highly alkaline (pH ${ph}) — apply Gypsum.`); s+=3; }
    else if (ph>R.ph_range[1])   { risks.push(`🟡 Slightly alkaline — apply Sulphur @ 20 kg/ha.`); s+=1; }
    if      (rain<R.min_rain*0.5){ risks.push(`🔴 Critical water shortage (${rain} mm) — irrigation essential.`); s+=3; }
    else if (rain<R.min_rain)    { risks.push(`🟡 Below-optimal rainfall — plan extra irrigations.`); s+=1; }
    if      (rain>R.max_rain*1.3){ risks.push(`🔴 Excessive rainfall — waterlogging and disease risk.`); s+=3; }
    else if (rain>R.max_rain)    { risks.push(`🟡 Above-optimal rainfall — ensure good drainage.`); s+=1; }
    if      (temp>R.max_temp+3)  { risks.push(`🔴 Heat stress (${temp}°C) — significant yield loss expected.`); s+=3; }
    else if (temp>R.max_temp)    { risks.push(`🟡 Temperature slightly high — use mulching.`); s+=1; }
    if      (temp<R.min_temp-3)  { risks.push(`🔴 Cold stress (${temp}°C) — frost damage possible.`); s+=3; }
    else if (temp<R.min_temp)    { risks.push(`🟡 Temperature slightly low — consider delayed sowing.`); s+=1; }
  }
  return { risk_level:s===0?"Low":s<=2?"Low-Medium":s<=5?"Medium":s<=9?"High":"Critical", risks };
}

// ═══════════════════════════════════════════════════════════════════
//  MODEL — TRAIN ONCE, SAVE, LOAD INSTANTLY
// ═══════════════════════════════════════════════════════════════════

const FEAT_NAMES = ["Nitrogen","Phosphorus","Potassium","Temperature","Humidity","pH","Rainfall"];
let MODEL=null, MODEL_ACC="N/A", TRAIN_TIME="0", FEAT_IMP=[];

function loadOrTrain() {
  // ── Try loading saved model first ────────────────────────────────────────
  if (RandomForest.exists(MODEL_CACHE)) {
    try {
      console.log("📂  Loading saved model from model_cache.json...");
      const t0 = Date.now();
      MODEL      = RandomForest.load(MODEL_CACHE);
      TRAIN_TIME = "0 (cached)";
      FEAT_IMP   = MODEL.featureImportance();
      // read stored accuracy from a sidecar file if it exists
      const fs = require("fs");
      const metaPath = MODEL_CACHE.replace(".json","_meta.json");
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath,"utf8"));
        MODEL_ACC = meta.accuracy;
      }
      console.log(`✅  Model loaded in ${((Date.now()-t0)/1000).toFixed(2)}s | Crops: ${MODEL.classes.length}`);
      console.log(`📊  Cached accuracy: ${MODEL_ACC}%`);
      console.log(`💡  To retrain: delete model_cache.json then restart\n`);
      return;
    } catch(e) {
      console.log("⚠️  Cache corrupt — retraining...\n");
    }
  }

  // ── Train fresh ───────────────────────────────────────────────────────────
  console.log("🤖  First run — training India-focused Random Forest...");
  console.log("⏳  This takes ~3 minutes. Will never retrain again after this.\n");
  const t0 = Date.now();
  const { X, y } = generateDataset();
  const sp = Math.floor(X.length*0.8);
  MODEL = new RandomForest({ nTrees:120, maxDepth:14, minSamples:2, seed:42 });
  MODEL.train(X.slice(0,sp), y.slice(0,sp));
  // Evaluate
  let ok=0; const Xte=X.slice(sp), yte=y.slice(sp);
  for(let i=0;i<Xte.length;i++) if(MODEL.predict(Xte[i]).label===yte[i]) ok++;
  MODEL_ACC  = (ok/Xte.length*100).toFixed(1);
  TRAIN_TIME = ((Date.now()-t0)/1000).toFixed(1);
  FEAT_IMP   = MODEL.featureImportance();
  // Save model
  MODEL.save(MODEL_CACHE);
  // Save meta
  const fs = require("fs");
  fs.writeFileSync(MODEL_CACHE.replace(".json","_meta.json"), JSON.stringify({accuracy:MODEL_ACC, trained_at:new Date().toISOString(), samples:X.length, crops:MODEL.classes.length}));
  console.log(`\n✅  Trained in ${TRAIN_TIME}s | Test accuracy: ${MODEL_ACC}% | ${MODEL.classes.length} crops`);
  console.log(`💾  Model saved to model_cache.json — next restart will be instant!\n`);
}

// Train/load synchronously at startup
loadOrTrain();

// ═══════════════════════════════════════════════════════════════════
//  IN-MEMORY HISTORY
// ═══════════════════════════════════════════════════════════════════
const history = [];
const cap = s => s ? s[0].toUpperCase()+s.slice(1) : "";

// ═══════════════════════════════════════════════════════════════════
//  ROUTES
// ═══════════════════════════════════════════════════════════════════

app.get("/", (req,res) => res.json({
  status:"ok",
  message:"CropSense DSS v3.1 — India Focused 🌾",
  model_status: MODEL ? "ready" : "loading",
  model:{ trees:120, features:FEAT_NAMES, test_accuracy:`${MODEL_ACC}%`,
    trained_in:`${TRAIN_TIME}s`, crops:MODEL?.classes?.length||0,
    feature_importance: MODEL ? FEAT_NAMES.map((n,i)=>({feature:n, importance:(FEAT_IMP[i]*100).toFixed(1)+"%"})) : [] },
  tip:"To retrain from scratch: delete model_cache.json in backend folder",
}));

app.post("/api/user", (req,res) => {
  const { name, email, state, district, language } = req.body;
  if (!name||!email) return res.status(400).json({ error:"name and email required" });
  res.json({ ok:true, user:{ name, email, state, district, language:language||"en" } });
});

app.post("/api/recommend", async (req,res) => {
  if (!MODEL) return res.status(503).json({ error:"Model is still loading, please wait a moment." });

  const { nitrogen,phosphorus,potassium,temperature,humidity,ph,rainfall,
          location,name,state,district } = req.body;

  for (const [key,val] of Object.entries({nitrogen,phosphorus,potassium,temperature,humidity,ph,rainfall})) {
    if (val===undefined||val===null||val==="") return res.status(400).json({ error:`Missing field: ${key}` });
    if (isNaN(Number(val))) return res.status(400).json({ error:`${key} must be a number` });
  }

  const n=+nitrogen, p=+phosphorus, k=+potassium,
        temp=+temperature, hum=+humidity, phv=+ph, rain=+rainfall;
  const loc = String(location||"").trim();

  // ML prediction
  const { probabilities } = MODEL.predict([n,p,k,temp,hum,phv,rain]);
  // Hybrid re-rank
  const ranked = hybridRecommend(probabilities,n,p,k,temp,hum,phv,rain);
  if (!ranked.length) return res.status(422).json({ error:"No suitable crop found. Please check your input values." });

  const topCrop = ranked[0].crop;
  const topConf = Math.min(92, Math.round(ranked[0].prob*100*1.8));

  // Top 3
  const top3 = ranked.slice(0,3).map((c,i)=>({
    crop:c.crop, name:cap(c.crop),
    confidence: Math.max(15, Math.min(92-i*8, Math.round(c.prob*100*1.8))),
  }));

  // Live price
  const livePrice   = await fetchLivePrice(topCrop);
  const priceSource = priceCache[topCrop]?.source||"static";
  const mkt         = CROP_MARKET[topCrop]||{};
  const yieldQ      = mkt.yield||10;
  const gross       = yieldQ*livePrice;
  const cost        = Math.round(gross*0.42);

  const profit = {
    yield_per_acre:   `${yieldQ} quintals/acre`,
    market_price:     `₹${livePrice.toLocaleString("en-IN")}/quintal`,
    price_range:      mkt.price_min ? `₹${mkt.price_min.toLocaleString("en-IN")} – ₹${mkt.price_max.toLocaleString("en-IN")}` : "—",
    price_source:     priceSource==="live" ? "🟢 Live Agmarknet price" : "🟡 Approximate mandi price",
    gross_revenue:    `₹${gross.toLocaleString("en-IN")}`,
    cultivation_cost: `₹${cost.toLocaleString("en-IN")}`,
    estimated_profit: `₹${(gross-cost).toLocaleString("en-IN")}`,
    best_season:      mkt.season||"—",
    crop_duration:    mkt.duration||"—",
    water_requirement:mkt.water||"—",
  };

  const top_crops = await Promise.all(top3.map(async c=>{
    const pr = await fetchLivePrice(c.crop);
    const yQ = CROP_MARKET[c.crop]?.yield||10;
    return { ...c, profit:{ yield_per_acre:`${yQ} quintals/acre`, market_price:`₹${pr.toLocaleString("en-IN")}/quintal`, estimated_profit:`₹${Math.round(yQ*pr*0.58).toLocaleString("en-IN")}` }};
  }));

  const explanation           = explain(topCrop,n,p,k,temp,hum,phv,rain);
  const { risk_level, risks } = analyseRisks(topCrop,n,p,k,temp,hum,phv,rain);
  const tips                  = CROP_TIPS[topCrop]||DEFAULT_TIPS;

  const alternatives = [];
  if (rain<700||hum<50) alternatives.push(`💧 Dry conditions detected — Bajra, Jowar and Groundnut are low-risk drought-tolerant alternatives.`);
  if (top3[1]?.confidence>=30) alternatives.push(`📊 ${cap(top3[1].crop)} is your 2nd best match (${top3[1].confidence}%) — compare local market prices before deciding.`);
  if (rain>1200) alternatives.push(`🌧️ High rainfall also suits Sugarcane and Banana in your region.`);
  if (!alternatives.length) alternatives.push(`${cap(top3[1]?.crop||"maize")} is a viable alternative with similar soil requirements.`);

  const soil_health = {
    nitrogen:   n<40?"Low":n>160?"Excess":"Adequate",
    phosphorus: p<20?"Low":p>100?"Excess":"Adequate",
    potassium:  k<20?"Low":k>180?"Excess":"Adequate",
    ph_status:  phv<5.5?"Acidic":phv>8?"Alkaline":phv<6?"Slightly Acidic":phv>7.5?"Slightly Alkaline":"Neutral",
    overall:    risks.length===0?"Excellent":risks.length<=2?"Good":risks.length<=4?"Fair":"Poor",
  };

  // Save to history
  history.unshift({ id:history.length+1, name:name||null, state:state||null, district:district||null,
    nitrogen:n, phosphorus:p, potassium:k, temperature:temp, humidity:hum, ph:phv, rainfall:rain,
    location:loc, recommended_crop:topCrop, confidence:topConf, risk_level,
    estimated_profit:profit.estimated_profit, created_at:new Date().toISOString() });
  if (history.length>200) history.pop();

  res.json({
    recommended_crop:topCrop, confidence:topConf, tips,        // backward-compatible
    top_crops, explanation, profit, risk_level, risks, alternatives, soil_health,
    meta:{ model:"Hybrid RF + India Rules", accuracy:`${MODEL_ACC}%`, crops_evaluated:Object.keys(CROP_RULES).length, price_source:priceSource, analysed_at:new Date().toISOString() },
  });
});

app.get("/api/history", (req,res) => {
  const limit = Math.min(+req.query.limit||20,100);
  res.json({ total:history.length, records:history.slice(0,limit), source:"memory" });
});

app.get("/api/geocode", async (req,res) => {
  const { lat,lon } = req.query;
  if (!lat||!lon) return res.status(400).json({ error:"lat and lon required" });
  try {
    const fetch = require("node-fetch");
    const d = await (await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,{headers:{"User-Agent":"CropSense/3.1"},timeout:5000})).json();
    const a = d.address||{};
    res.json({ city:a.city||a.town||a.village||"", district:a.county||a.state_district||"", state:a.state||"", display:d.display_name||"" });
  } catch(_) { res.status(500).json({ error:"Geocode failed" }); }
});

const PORT = process.env.PORT||5000;
app.listen(PORT, ()=>{
  console.log(`
╔══════════════════════════════════════════════════════════╗
║  🌾  CropSense DSS v3.1 — India Focused                  ║
╠══════════════════════════════════════════════════════════╣
║  POST /api/recommend  →  Crop recommendation             ║
║  GET  /api/history    →  Past recommendations            ║
║  GET  /api/geocode    →  Reverse geocoding               ║
║  GET  /               →  Health + model info             ║
╠══════════════════════════════════════════════════════════╣
║  Model    : ${MODEL_ACC}% accuracy | ${MODEL?.classes?.length||0} India crops               ║
║  Storage  : In-memory (no Supabase needed)               ║
║  Cache    : model_cache.json (instant restart ⚡)        ║
╚══════════════════════════════════════════════════════════╝
`);
});
