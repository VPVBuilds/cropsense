import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useScroll, useTransform, useMotionValue, useSpring } from "framer-motion";

// ── Data ──────────────────────────────────────────────────────────────────────
const SOIL_PRESETS = {
  "":       { en:"Select Soil Type",       mr:"माती प्रकार निवडा",       hi:"मिट्टी का प्रकार चुनें",        n:"",  p:"",  k:"",  desc_en:"",  desc_mr:"",  desc_hi:"" },
  alluvial: { en:"Alluvial Soil",          mr:"गाळाची माती",              hi:"जलोढ़ मिट्टी",                 n:80,  p:40,  k:50,
    desc_en:"Fertile soil found near rivers. Best for rice, wheat, sugarcane.",
    desc_mr:"नद्यांजवळ सापडणारी सुपीक माती. भात, गहू, ऊसासाठी उत्तम.",
    desc_hi:"नदियों के किनारे पाई जाने वाली उपजाऊ मिट्टी। धान, गेहूं के लिए उत्तम।" },
  black:    { en:"Black / Regur Soil",     mr:"काळी / रेगूर माती",       hi:"काली / रेगुर मिट्टी",           n:60,  p:35,  k:70,
    desc_en:"Rich in clay, holds moisture well. Ideal for cotton and soybean.",
    desc_mr:"चिकण माती भरपूर, ओलावा धरते. कापूस, सोयाबीनसाठी आदर्श.",
    desc_hi:"मिट्टी में चिकनाई अधिक, नमी बनाए रखती है। कपास के लिए आदर्श।" },
  red:      { en:"Red & Laterite Soil",    mr:"लाल व लॅटेराइट माती",    hi:"लाल और लैटेराइट मिट्टी",       n:40,  p:20,  k:30,
    desc_en:"Low nutrients, acidic. Good for groundnut, millets with fertiliser.",
    desc_mr:"पोषण कमी, आम्लयुक्त. खत टाकल्यास शेंगदाणे, बाजरीसाठी चांगली.",
    desc_hi:"पोषक तत्व कम, अम्लीय। उर्वरक के साथ मूंगफली, बाजरे के लिए अच्छी।" },
  clay:     { en:"Clay Soil",              mr:"चिकण माती",               hi:"चिकनी मिट्टी",                 n:70,  p:45,  k:60,
    desc_en:"Heavy soil, retains water and nutrients. Suitable for paddy and jute.",
    desc_mr:"जड माती, पाणी व पोषण टिकवते. भात व ज्यूटसाठी योग्य.",
    desc_hi:"भारी मिट्टी, पानी और पोषक तत्व बनाए रखती है। धान के लिए उपयुक्त।" },
  sandy:    { en:"Sandy Soil",             mr:"वालुकामय माती",           hi:"रेतीली मिट्टी",                n:20,  p:15,  k:25,
    desc_en:"Drains fast, low nutrients. Best for groundnut, watermelon, carrots.",
    desc_mr:"पाणी लवकर निघते, पोषण कमी. शेंगदाणे, टरबूजसाठी उत्तम.",
    desc_hi:"पानी जल्दी निकलता है, पोषण कम। मूंगफली, तरबूज के लिए उत्तम।" },
  loamy:    { en:"Loamy Soil",             mr:"चिकटमिश्रित माती",        hi:"दोमट मिट्टी",                  n:75,  p:50,  k:55,
    desc_en:"Best all-purpose soil. Balanced drainage and nutrients for most crops.",
    desc_mr:"सर्वोत्तम माती. संतुलित निचरा व पोषण — बहुतेक पिकांसाठी योग्य.",
    desc_hi:"सर्वोत्तम मिट्टी। संतुलित जल निकासी और पोषण — अधिकांश फसलों के लिए।" },
};

// ── Translations ──────────────────────────────────────────────────────────────
const T = {
  en: {
    brand:"CropSense", tagline:"AI Agriculture",
    hero_title:"The Future of", hero_gradient:"Crop Intelligence", hero_end:"is Here",
    hero_sub:"Input soil chemistry and climate data. Our ML engine analyses 7 agronomic parameters across 22 crop varieties to deliver actionable recommendations.",
    analyse_btn:"Analyse My Field →", how_btn:"How It Works ↓",
    login_title:"Your Details", login_sub:"Help us personalise recommendations for your region.",
    name_label:"Full Name", email_label:"Email", state_label:"State", district_label:"District",
    soil_label:"Soil Profile", soil_type_label:"Soil Type — Auto-fills NPK",
    nutrients_label:"Soil Nutrients", climate_label:"Climate Parameters",
    location_fetching:"Acquiring location data…",
    analyse_cta:"Analyse & Recommend →", processing:"Processing…",
    result_title:"AI Recommended Crop", confidence_label:"Confidence Score",
    top3_label:"Top 3 Crop Rankings", profit_label:"Profit Estimation (per acre)",
    risk_label:"Risk Analysis", explain_label:"Why This Crop?",
    tips_label:"Expert Cultivation Tips", alt_label:"Smart Alternatives",
    new_analysis:"← New Analysis",
    yield:"Yield", price:"Market Price", gross:"Gross Revenue",
    cost:"Cultivation Cost", net:"Est. Net Profit", season:"Season",
    duration:"Duration", water:"Water",
    platform:"Platform", process:"Process", analyse:"Analyse", get_started:"Get Started",
    nav_p:"Platform", nav_pr:"Process", nav_a:"Analyse",
    lang_label:"Language",
  },
  mr: {
    brand:"क्रॉपसेन्स", tagline:"AI शेती",
    hero_title:"पीक बुद्धिमत्तेचे", hero_gradient:"भविष्य", hero_end:"येथे आहे",
    hero_sub:"माती आणि हवामान डेटा द्या. आमचे ML इंजिन २२ पीक प्रकारांमध्ये ७ कृषी मापदंड विश्लेषण करते.",
    analyse_btn:"माझ्या शेताचे विश्लेषण →", how_btn:"हे कसे काम करते ↓",
    login_title:"आपली माहिती", login_sub:"आपल्या प्रदेशासाठी शिफारसी वैयक्तिकृत करण्यात मदत करा.",
    name_label:"पूर्ण नाव", email_label:"ईमेल", state_label:"राज्य", district_label:"जिल्हा",
    soil_label:"माती प्रोफाइल", soil_type_label:"माती प्रकार — NPK स्वयं-भरण",
    nutrients_label:"मातीतील पोषकद्रव्ये", climate_label:"हवामान मापदंड",
    location_fetching:"स्थान डेटा मिळवत आहे…",
    analyse_cta:"विश्लेषण करा आणि शिफारस करा →", processing:"प्रक्रिया सुरू…",
    result_title:"AI शिफारस केलेले पीक", confidence_label:"विश्वास गुण",
    top3_label:"शीर्ष ३ पीक क्रमवारी", profit_label:"नफा अंदाज (प्रति एकर)",
    risk_label:"जोखीम विश्लेषण", explain_label:"हे पीक का?",
    tips_label:"तज्ञ शेती टिप्स", alt_label:"स्मार्ट पर्याय",
    new_analysis:"← नवीन विश्लेषण",
    yield:"उत्पादन", price:"बाजारभाव", gross:"एकूण उत्पन्न",
    cost:"शेती खर्च", net:"अंदाजित नफा", season:"हंगाम",
    duration:"कालावधी", water:"पाणी",
    platform:"प्लॅटफॉर्म", process:"प्रक्रिया", analyse:"विश्लेषण", get_started:"सुरुवात करा",
    nav_p:"प्लॅटफॉर्म", nav_pr:"प्रक्रिया", nav_a:"विश्लेषण",
    lang_label:"भाषा",
  },
  hi: {
    brand:"क्रॉपसेंस", tagline:"AI कृषि",
    hero_title:"फसल बुद्धिमत्ता का", hero_gradient:"भविष्य", hero_end:"यहाँ है",
    hero_sub:"मिट्टी और जलवायु डेटा दर्ज करें। हमारा ML इंजिन 22 फसल किस्मों में 7 कृषि मापदंडों का विश्लेषण करता है।",
    analyse_btn:"मेरे खेत का विश्लेषण करें →", how_btn:"यह कैसे काम करता है ↓",
    login_title:"आपकी जानकारी", login_sub:"अपने क्षेत्र के लिए सुझाव व्यक्तिगत बनाने में मदद करें।",
    name_label:"पूरा नाम", email_label:"ईमेल", state_label:"राज्य", district_label:"जिला",
    soil_label:"मिट्टी प्रोफाइल", soil_type_label:"मिट्टी का प्रकार — NPK स्वतः भरें",
    nutrients_label:"मिट्टी के पोषक तत्व", climate_label:"जलवायु मापदंड",
    location_fetching:"स्थान डेटा प्राप्त हो रहा है…",
    analyse_cta:"विश्लेषण करें और सुझाव दें →", processing:"प्रक्रिया जारी है…",
    result_title:"AI अनुशंसित फसल", confidence_label:"विश्वास स्कोर",
    top3_label:"शीर्ष 3 फसल रैंकिंग", profit_label:"लाभ अनुमान (प्रति एकड़)",
    risk_label:"जोखिम विश्लेषण", explain_label:"यह फसल क्यों?",
    tips_label:"विशेषज्ञ खेती सुझाव", alt_label:"स्मार्ट विकल्प",
    new_analysis:"← नया विश्लेषण",
    yield:"उपज", price:"बाजार भाव", gross:"कुल आय",
    cost:"खेती लागत", net:"अनुमानित लाभ", season:"मौसम",
    duration:"अवधि", water:"पानी",
    platform:"प्लेटफॉर्म", process:"प्रक्रिया", analyse:"विश्लेषण", get_started:"शुरू करें",
    nav_p:"प्लेटफॉर्म", nav_pr:"प्रक्रिया", nav_a:"विश्लेषण",
    lang_label:"भाषा",
  },
};

// Crop images from Wikipedia Commons (reliable, free)
const CROP_IMAGES = {
  rice:       "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/White_rice.jpg/320px-White_rice.jpg",
  maize:      "https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/Zea_mays_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-283.jpg/240px-Zea_mays_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-283.jpg",
  chickpea:   "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Chickpeas%2C_whole_dried.jpg/320px-Chickpeas%2C_whole_dried.jpg",
  kidneybeans:"https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Kidney_beans.jpg/320px-Kidney_beans.jpg",
  mungbean:   "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Mung_beans.jpg/320px-Mung_beans.jpg",
  blackgram:  "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Black_Lentils.jpg/320px-Black_Lentils.jpg",
  lentil:     "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Black_Lentils.jpg/320px-Black_Lentils.jpg",
  pigeonpeas: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4f/Cajanus_cajan_fruits.jpg/320px-Cajanus_cajan_fruits.jpg",
  mothbeans:  "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Chickpeas%2C_whole_dried.jpg/320px-Chickpeas%2C_whole_dried.jpg",
  pomegranate:"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Pomegranate_fruit_-_whole.jpg/320px-Pomegranate_fruit_-_whole.jpg",
  banana:     "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Banana-Platano.jpg/320px-Banana-Platano.jpg",
  mango:      "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Mango_Pic2.jpg/320px-Mango_Pic2.jpg",
  grapes:     "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Table_grapes_on_white.jpg/320px-Table_grapes_on_white.jpg",
  watermelon: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Watermelon_seedless.jpg/320px-Watermelon_seedless.jpg",
  muskmelon:  "https://upload.wikimedia.org/wikipedia/commons/thumb/6/68/Cantaloupes.jpg/320px-Cantaloupes.jpg",
  apple:      "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/Red_Apple.jpg/320px-Red_Apple.jpg",
  orange:     "https://upload.wikimedia.org/wikipedia/commons/thumb/4/43/Oranges_and_orange_juice.jpg/320px-Oranges_and_orange_juice.jpg",
  papaya:     "https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Carica_papaya_on_white_background.jpg/240px-Carica_papaya_on_white_background.jpg",
  coconut:    "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f2/Coconut_on_white.jpg/320px-Coconut_on_white.jpg",
  cotton:     "https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Cotton_crop.jpg/320px-Cotton_crop.jpg",
  jute:       "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Jute_field.jpg/320px-Jute_field.jpg",
  coffee:     "https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/A_small_cup_of_coffee.JPG/320px-A_small_cup_of_coffee.JPG",
};
const CROP_EMOJI = {
  rice:"🌾",wheat:"🌾",maize:"🌽",cotton:"🌿",sugarcane:"🎋",jute:"🌱",
  coffee:"☕",tea:"🍵",rubber:"🌳",coconut:"🥥",papaya:"🍈",orange:"🍊",
  apple:"🍎",muskmelon:"🍈",watermelon:"🍉",grapes:"🍇",mango:"🥭",
  banana:"🍌",pomegranate:"🍎",lentil:"🫘",blackgram:"🫘",mungbean:"🫘",
  mothbeans:"🫘",pigeonpeas:"🫘",kidneybeans:"🫘",chickpea:"🫘",default:"🌱",
};
const getCropEmoji = c => CROP_EMOJI[c?.toLowerCase()] ?? CROP_EMOJI.default;
const getCropImage = c => CROP_IMAGES[c?.toLowerCase()] ?? null;

// ── Particle canvas ───────────────────────────────────────────────────────────
function ParticleField() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf;
    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    const pts = Array.from({ length:55 }, () => ({
      x:  Math.random() * window.innerWidth,
      y:  Math.random() * window.innerHeight,
      vx: (Math.random() - .5) * .28,
      vy: (Math.random() - .5) * .28,
      r:  Math.random() * 1.4 + .4,
      o:  Math.random() * .35 + .08,
    }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width)  p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(134,197,82,${p.o})`;
        ctx.fill();
      });
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
          const d  = Math.sqrt(dx*dx + dy*dy);
          if (d < 110) {
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.strokeStyle = `rgba(134,197,82,${.1 * (1 - d/110)})`;
            ctx.lineWidth = .5;
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={canvasRef} style={{ position:"absolute", inset:0, zIndex:1, pointerEvents:"none" }}/>;
}

// ── Cursor glow that follows mouse ───────────────────────────────────────────
function CursorGlow() {
  const x = useMotionValue(-300);
  const y = useMotionValue(-300);
  const sx = useSpring(x, { stiffness:60, damping:16 });
  const sy = useSpring(y, { stiffness:60, damping:16 });

  useEffect(() => {
    const move = e => { x.set(e.clientX); y.set(e.clientY); };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  return (
    <>
      {/* large soft glow */}
      <motion.div style={{
        position:"fixed", pointerEvents:"none", zIndex:9998,
        left:sx, top:sy, translateX:"-50%", translateY:"-50%",
        width:520, height:520, borderRadius:"50%",
        background:"radial-gradient(circle,rgba(134,197,82,.07) 0%,transparent 65%)",
      }}/>
      {/* small bright dot */}
      <motion.div style={{
        position:"fixed", pointerEvents:"none", zIndex:9999,
        left:sx, top:sy, translateX:"-50%", translateY:"-50%",
        width:10, height:10, borderRadius:"50%",
        background:"rgba(134,197,82,.85)",
        boxShadow:"0 0 14px rgba(134,197,82,.8), 0 0 30px rgba(134,197,82,.4)",
      }}/>
    </>
  );
}

// ── Glow card — glows where cursor enters ────────────────────────────────────
function GlowCard({ children, style, delay=0 }) {
  const ref = useRef(null);
  const [glowPos, setGlowPos] = useState({ x:"50%", y:"50%" });
  const [hovered, setHovered] = useState(false);

  const onMove = e => {
    const r = ref.current.getBoundingClientRect();
    setGlowPos({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <motion.div ref={ref}
      initial={{ opacity:0, y:24 }}
      whileInView={{ opacity:1, y:0 }}
      viewport={{ once:true, margin:"-30px" }}
      transition={{ duration:.6, ease:[.22,1,.36,1], delay }}
      onMouseMove={onMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position:"relative", overflow:"hidden",
        background:"rgba(255,255,255,.025)",
        border:`1px solid ${hovered ? "rgba(134,197,82,.28)" : "rgba(134,197,82,.1)"}`,
        borderRadius:18, padding:"28px 30px", marginBottom:14,
        transition:"border-color .3s",
        ...style,
      }}>
      {/* cursor spotlight */}
      <div style={{
        position:"absolute", pointerEvents:"none", zIndex:0,
        left: glowPos.x, top: glowPos.y,
        transform:"translate(-50%,-50%)",
        width:280, height:280, borderRadius:"50%",
        background:"radial-gradient(circle,rgba(134,197,82,.1) 0%,transparent 65%)",
        opacity: hovered ? 1 : 0,
        transition:"opacity .4s",
      }}/>
      {/* shimmer top */}
      <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"linear-gradient(90deg,transparent,rgba(134,197,82,.4),transparent)", zIndex:1 }}/>
      <div style={{ position:"relative", zIndex:2 }}>
        {children}
      </div>
    </motion.div>
  );
}

// ── Glow button ───────────────────────────────────────────────────────────────
function GlowBtn({ children, onClick, primary=false, fullWidth=false }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({ x:"50%", y:"50%" });
  const [hov, setHov] = useState(false);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness:200, damping:20 });
  const sy = useSpring(my, { stiffness:200, damping:20 });

  const onMove = e => {
    const r = ref.current.getBoundingClientRect();
    setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
    mx.set((e.clientX - r.left - r.width/2)  * .18);
    my.set((e.clientY - r.top  - r.height/2) * .18);
  };
  const onLeave = () => { mx.set(0); my.set(0); setHov(false); };

  return (
    <motion.button ref={ref}
      style={{
        x:sx, y:sy,
        position:"relative", overflow:"hidden",
        width: fullWidth ? "100%" : "auto",
        padding: fullWidth ? "20px 28px" : primary ? "16px 36px" : "16px 28px",
        borderRadius:10,
        background: primary
          ? "linear-gradient(135deg,#1a5c08,#2a8010 50%,#86c552)"
          : "transparent",
        color: primary ? "#fff" : "rgba(255,255,255,.45)",
        fontSize: fullWidth ? 15 : 15,
        fontWeight:700,
        border: primary ? "none" : "1px solid rgba(255,255,255,.12)",
        cursor:"pointer",
        fontFamily:"'Plus Jakarta Sans',sans-serif",
        letterSpacing: fullWidth ? ".06em" : ".04em",
        textTransform: fullWidth ? "uppercase" : "none",
        boxShadow: primary && !fullWidth ? "0 8px 32px rgba(134,197,82,.3)" : "none",
        display:"flex", alignItems:"center", justifyContent:"center", gap:10,
      }}
      onMouseMove={onMove}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={onLeave}
      whileHover={primary
        ? { boxShadow:"0 0 40px rgba(134,197,82,.55), 0 12px 40px rgba(134,197,82,.35)" }
        : { borderColor:"rgba(134,197,82,.5)", color:"rgba(134,197,82,.9)" }}
      whileTap={{ scale:.96 }}
      onClick={onClick}>
      {/* spotlight inside button */}
      <div style={{
        position:"absolute", pointerEvents:"none",
        left:pos.x, top:pos.y, transform:"translate(-50%,-50%)",
        width:120, height:120, borderRadius:"50%",
        background:"radial-gradient(circle,rgba(255,255,255,.18) 0%,transparent 65%)",
        opacity: hov ? 1 : 0, transition:"opacity .3s",
      }}/>
      <span style={{ position:"relative", zIndex:1 }}>{children}</span>
    </motion.button>
  );
}


// ── Hero Visual — animated AI dashboard card ─────────────────────────────────
const CROP_CARDS = [
  { emoji:"🌾", name:"Rice",   conf:94, color:"#86c552" },
  { emoji:"🌽", name:"Maize",  conf:87, color:"#f0c040" },
  { emoji:"🥭", name:"Mango",  conf:78, color:"#f0a040" },
  { emoji:"🍊", name:"Orange", conf:91, color:"#f07030" },
];

function HeroVisual() {
  const [active, setActive] = useState(0);
  const [tick,   setTick]   = useState(0);
  const barBase = [65,82,55,91,70,88,60];
  const [barVals, setBarVals] = useState(barBase);

  useEffect(() => {
    const id = setInterval(() => {
      setActive(a => (a + 1) % CROP_CARDS.length);
      setTick(t => t + 1);
    }, 2400);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setBarVals(barBase.map(b => Math.max(32, Math.min(96, b + (Math.random()-.5)*20))));
  }, [tick]);

  return (
    <div style={{ position:"relative", width:"100%", maxWidth:460, margin:"0 auto" }}>
      {/* outer glow */}
      <motion.div animate={{ scale:[1,1.1,1], opacity:[.25,.5,.25] }} transition={{ duration:4, repeat:Infinity }}
        style={{ position:"absolute", inset:-40, borderRadius:32, background:"radial-gradient(ellipse,rgba(134,197,82,.15) 0%,transparent 68%)", pointerEvents:"none" }}/>

      {/* main glass card */}
      <motion.div
        initial={{ opacity:0, y:32, scale:.94 }} animate={{ opacity:1, y:0, scale:1 }}
        transition={{ duration:.9, ease:[.22,1,.36,1], delay:.3 }}
        style={{ background:"rgba(255,255,255,.04)", backdropFilter:"blur(24px)", border:"1px solid rgba(134,197,82,.18)", borderRadius:24, padding:28, position:"relative", overflow:"hidden" }}>

        {/* shimmer top border */}
        <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"linear-gradient(90deg,transparent,rgba(134,197,82,.6),transparent)" }}/>

        {/* header */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:22 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <motion.div animate={{ scale:[1,1.4,1], opacity:[.6,1,.6] }} transition={{ duration:1.5, repeat:Infinity }}
              style={{ width:8, height:8, borderRadius:"50%", background:"#86c552", boxShadow:"0 0 10px #86c552" }}/>
            <span style={{ fontSize:11, fontWeight:700, color:"rgba(134,197,82,.7)", letterSpacing:".14em", textTransform:"uppercase" }}>AI Processing Live</span>
          </div>
          <span style={{ fontSize:10, color:"rgba(200,220,200,.25)", fontWeight:500 }}>CropSense v2.0</span>
        </div>

        {/* active crop card */}
        <AnimatePresence mode="wait">
          <motion.div key={active}
            initial={{ opacity:0, x:18, scale:.96 }} animate={{ opacity:1, x:0, scale:1 }} exit={{ opacity:0, x:-18, scale:.96 }}
            transition={{ duration:.38, ease:[.22,1,.36,1] }}
            style={{ background:"rgba(134,197,82,.07)", border:"1px solid rgba(134,197,82,.2)", borderRadius:16, padding:"16px 20px", marginBottom:22, display:"flex", alignItems:"center", gap:14 }}>
            <div style={{ fontSize:42, lineHeight:1, filter:"drop-shadow(0 4px 14px rgba(0,0,0,.45))" }}>
              {CROP_CARDS[active].emoji}
            </div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:10, color:"rgba(134,197,82,.5)", fontWeight:700, letterSpacing:".12em", textTransform:"uppercase", marginBottom:4 }}>Top Recommendation</div>
              <div style={{ fontSize:20, fontWeight:800, color:"#f4faf4", fontFamily:"inherit", marginBottom:7 }}>{CROP_CARDS[active].name}</div>
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <div style={{ flex:1, height:4, background:"rgba(255,255,255,.06)", borderRadius:99, overflow:"hidden" }}>
                  <motion.div initial={{ width:0 }} animate={{ width:`${CROP_CARDS[active].conf}%` }} transition={{ duration:.6, ease:[.22,1,.36,1] }}
                    style={{ height:"100%", borderRadius:99, background:`linear-gradient(90deg,${CROP_CARDS[active].color}66,${CROP_CARDS[active].color})` }}/>
                </div>
                <span style={{ fontSize:13, fontWeight:800, color:CROP_CARDS[active].color }}>{CROP_CARDS[active].conf}%</span>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* bar chart */}
        <div style={{ marginBottom:22 }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10 }}>
            <span style={{ fontSize:10, color:"rgba(134,197,82,.4)", fontWeight:700, letterSpacing:".1em", textTransform:"uppercase" }}>Soil Parameter Analysis</span>
            <motion.span animate={{ opacity:[.3,1,.3] }} transition={{ duration:1.6, repeat:Infinity }}
              style={{ fontSize:10, color:"rgba(134,197,82,.5)", fontWeight:600 }}>● Live</motion.span>
          </div>
          <div style={{ display:"flex", alignItems:"flex-end", gap:5, height:72 }}>
            {["N","P","K","pH","T","H","R"].map((label, i) => (
              <div key={i} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:5, height:"100%" }}>
                <div style={{ flex:1, width:"100%", display:"flex", alignItems:"flex-end" }}>
                  <motion.div
                    animate={{ height:`${barVals[i]}%` }}
                    transition={{ duration:.85, ease:[.22,1,.36,1], delay:i*.05 }}
                    style={{ width:"100%", borderRadius:"4px 4px 2px 2px",
                      background:`linear-gradient(180deg,rgba(134,197,82,.95),rgba(134,197,82,.25))`,
                      boxShadow:"0 0 6px rgba(134,197,82,.18)" }}/>
                </div>
                <span style={{ fontSize:9, color:"rgba(134,197,82,.3)", fontWeight:700 }}>{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 4 crop mini cards */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8 }}>
          {CROP_CARDS.map((c, i) => (
            <motion.div key={i}
              animate={{ scale:i===active?1.06:1, borderColor:i===active?"rgba(134,197,82,.45)":"rgba(134,197,82,.1)" }}
              transition={{ duration:.3 }}
              style={{ background:"rgba(255,255,255,.03)", border:"1px solid rgba(134,197,82,.1)", borderRadius:12, padding:"10px 4px", textAlign:"center" }}>
              <div style={{ fontSize:22, marginBottom:4 }}>{c.emoji}</div>
              <div style={{ fontSize:9, color:"rgba(200,220,200,.38)", fontWeight:600 }}>{c.name}</div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* floating stat chips */}
      {[
        { label:"Confidence", val:"94%", icon:"🎯", style:{ top:-20, right:-12 }, delay:0    },
        { label:"Parameters", val:"7/7", icon:"✅", style:{ top:90, left:-26   }, delay:.15  },
        { label:"Crops DB",   val:"22+", icon:"🌾", style:{ bottom:64, right:-26}, delay:.28  },
        { label:"Response",   val:"0.4s",icon:"⚡", style:{ bottom:-16, left:24 }, delay:.42  },
      ].map((chip, i) => (
        <motion.div key={i}
          initial={{ opacity:0, scale:.7 }}
          animate={{ opacity:1, scale:1, y:[0,-6,0] }}
          transition={{
            opacity:{ delay:.7+chip.delay, duration:.5 },
            scale:{ delay:.7+chip.delay, duration:.5, type:"spring", stiffness:200 },
            y:{ duration:3.2+i*.35, repeat:Infinity, ease:"easeInOut", delay:i*.6 },
          }}
          style={{ position:"absolute", ...chip.style,
            background:"rgba(8,18,8,.88)", backdropFilter:"blur(16px)",
            border:"1px solid rgba(134,197,82,.22)", borderRadius:12, padding:"8px 12px",
            display:"flex", alignItems:"center", gap:7, whiteSpace:"nowrap",
            boxShadow:"0 8px 24px rgba(0,0,0,.45), 0 0 0 1px rgba(134,197,82,.05)" }}>
          <span style={{ fontSize:14 }}>{chip.icon}</span>
          <div>
            <div style={{ fontSize:14, fontWeight:800, color:"#f4faf4", lineHeight:1.1 }}>{chip.val}</div>
            <div style={{ fontSize:9, color:"rgba(134,197,82,.45)", fontWeight:700, letterSpacing:".08em", textTransform:"uppercase" }}>{chip.label}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// ── Gradient animated text ────────────────────────────────────────────────────
function GradText({ children }) {
  return (
    <motion.span
      animate={{ backgroundPosition:["0% 50%","100% 50%","0% 50%"] }}
      transition={{ duration:5, repeat:Infinity, ease:"linear" }}
      style={{
        background:"linear-gradient(90deg,#86c552,#c8e6a0,#4caf50,#a5d6a7,#86c552)",
        backgroundSize:"300%",
        WebkitBackgroundClip:"text",
        WebkitTextFillColor:"transparent",
      }}>
      {children}
    </motion.span>
  );
}

// ── Magnetic button ───────────────────────────────────────────────────────────
function MagBtn({ children, onClick, primary }) {
  const ref = useRef(null);
  const mx  = useMotionValue(0);
  const my  = useMotionValue(0);
  const sx  = useSpring(mx, { stiffness:180, damping:18 });
  const sy  = useSpring(my, { stiffness:180, damping:18 });

  return (
    <motion.button ref={ref} style={{ x:sx, y:sy,
      padding: primary ? "16px 36px" : "16px 28px",
      borderRadius:10,
      background: primary ? "linear-gradient(135deg,#1a5c08,#86c552)" : "transparent",
      color: primary ? "#fff" : "rgba(255,255,255,.45)",
      fontSize:15, fontWeight:700, border: primary ? "none" : "1px solid rgba(255,255,255,.12)",
      cursor:"pointer", fontFamily:"'Plus Jakarta Sans',sans-serif",
      letterSpacing:".04em",
      boxShadow: primary ? "0 8px 32px rgba(134,197,82,.32)" : "none",
      transition:"color .25s, border-color .25s",
    }}
      onMouseMove={e => {
        const r = ref.current.getBoundingClientRect();
        mx.set((e.clientX - r.left - r.width  / 2) * .22);
        my.set((e.clientY - r.top  - r.height / 2) * .22);
      }}
      onMouseLeave={() => { mx.set(0); my.set(0); }}
      whileHover={ primary ? { boxShadow:"0 12px 40px rgba(134,197,82,.45)" } : { borderColor:"rgba(134,197,82,.4)", color:"rgba(134,197,82,.85)" }}
      whileTap={{ scale:.95 }}
      onClick={onClick}>
      {children}
    </motion.button>
  );
}

// ── Input field ───────────────────────────────────────────────────────────────
function Field({ label, id, type="number", value, onChange, placeholder, step, min, max, unit }) {
  const [focus, setFocus] = useState(false);
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
      <label htmlFor={id} style={{ fontSize:11, fontWeight:700, letterSpacing:".14em", textTransform:"uppercase", color: focus ? "#86c552" : "rgba(134,197,82,.38)", transition:"color .2s" }}>
        {label}
      </label>
      <div style={{ position:"relative" }}>
        <input id={id} type={type} value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocus(true)}
          onBlur={()  => setFocus(false)}
          placeholder={placeholder} step={step} min={min} max={max}
          style={{
            width:"100%", padding:"13px 18px", paddingRight: unit ? 50 : 18,
            borderRadius:10,
            border:`1.5px solid ${focus ? "rgba(134,197,82,.5)" : "rgba(134,197,82,.1)"}`,
            background: focus ? "rgba(134,197,82,.05)" : "rgba(255,255,255,.025)",
            color:"#e8f0e8", fontSize:14, outline:"none",
            fontFamily:"'Plus Jakarta Sans',sans-serif", fontWeight:500,
            transition:"all .25s",
            boxShadow: focus ? "0 0 0 4px rgba(134,197,82,.07)" : "none",
          }}/>
        {unit && <span style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)", fontSize:11, color:"rgba(134,197,82,.35)", fontWeight:700 }}>{unit}</span>}
      </div>
    </div>
  );
}

// ── Form panel ────────────────────────────────────────────────────────────────
function Panel({ icon, title, children, delay=0 }) {
  return (
    <motion.div
      initial={{ opacity:0, y:24 }}
      whileInView={{ opacity:1, y:0 }}
      viewport={{ once:true, margin:"-30px" }}
      transition={{ duration:.6, ease:[.22,1,.36,1], delay }}
      style={{
        background:"rgba(255,255,255,.025)",
        border:"1px solid rgba(134,197,82,.1)",
        borderRadius:18, padding:"28px 30px", marginBottom:14,
        position:"relative", overflow:"hidden",
      }}>
      <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"linear-gradient(90deg,transparent,rgba(134,197,82,.35),transparent)" }}/>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:22 }}>
        <div style={{ width:34, height:34, borderRadius:9, background:"rgba(134,197,82,.08)", border:"1px solid rgba(134,197,82,.18)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:17 }}>{icon}</div>
        <span style={{ fontSize:12, fontWeight:700, color:"rgba(134,197,82,.6)", letterSpacing:".1em", textTransform:"uppercase" }}>{title}</span>
      </div>
      {children}
    </motion.div>
  );
}

// ── Spinner ───────────────────────────────────────────────────────────────────
function Spinner() {
  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
      style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"60px 0", gap:18 }}>
      <div style={{ position:"relative", width:68, height:68 }}>
        {[0,1,2].map(i => (
          <motion.div key={i}
            animate={{ rotate: i%2===0 ? 360 : -360 }}
            transition={{ duration: 1.2 + i*.6, repeat:Infinity, ease:"linear" }}
            style={{ position:"absolute", inset: i*10, borderRadius:"50%", border:"1.5px solid transparent", borderTopColor:`rgba(134,197,82,${1-i*.28})` }}/>
        ))}
        <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22 }}>🌱</div>
      </div>
      <div style={{ textAlign:"center" }}>
        <motion.p animate={{ opacity:[.4,1,.4] }} transition={{ duration:1.8, repeat:Infinity }}
          style={{ color:"#86c552", fontSize:13, fontWeight:700, letterSpacing:".16em", textTransform:"uppercase", marginBottom:4 }}>
          Processing Parameters
        </motion.p>
        <p style={{ color:"rgba(134,197,82,.3)", fontSize:12 }}>Comparing against 22 crop profiles…</p>
      </div>
    </motion.div>
  );
}



// ── Indian States ─────────────────────────────────────────────────────────────
const INDIAN_STATES = ["Andhra Pradesh","Arunachal Pradesh","Assam","Bihar","Chhattisgarh","Goa","Gujarat","Haryana","Himachal Pradesh","Jharkhand","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Manipur","Meghalaya","Mizoram","Nagaland","Odisha","Punjab","Rajasthan","Sikkim","Tamil Nadu","Telangana","Tripura","Uttar Pradesh","Uttarakhand","West Bengal","Delhi","Jammu & Kashmir","Ladakh","Puducherry"];

// ── Language Switcher ─────────────────────────────────────────────────────────
function LangSwitcher({ lang, setLang }) {
  return (
    <div style={{ display:"flex", gap:4, alignItems:"center" }}>
      {[["EN","en"],["मर","mr"],["हि","hi"]].map(([label,code]) => (
        <motion.button key={code} onClick={() => setLang(code)}
          whileHover={{ scale:1.08 }} whileTap={{ scale:.92 }}
          style={{ padding:"5px 10px", borderRadius:6, border:`1px solid ${lang===code?"rgba(134,197,82,.6)":"rgba(134,197,82,.15)"}`,
            background: lang===code ? "rgba(134,197,82,.15)" : "transparent",
            color: lang===code ? "#86c552" : "rgba(255,255,255,.4)",
            fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:"'Plus Jakarta Sans',sans-serif",
            transition:"all .2s" }}>
          {label}
        </motion.button>
      ))}
    </div>
  );
}

// ── Login / Profile Modal ─────────────────────────────────────────────────────
function LoginModal({ lang, onSave, existing }) {
  const t = T[lang];
  const [form, setForm] = useState(existing || { name:"", email:"", state:"", district:"" });
  const [saving, setSaving] = useState(false);
  const set = k => v => setForm(f => ({...f,[k]:v}));

  const save = async () => {
    if (!form.name || !form.email || !form.state || !form.district) return;
    setSaving(true);
    try {
      await fetch("http://localhost:5000/api/user", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ ...form, language:lang }),
      });
    } catch(_) {}
    setSaving(false);
    onSave(form);
  };

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.75)", zIndex:2000, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
      <motion.div initial={{ scale:.9, y:20 }} animate={{ scale:1, y:0 }} exit={{ scale:.9, y:20 }}
        style={{ background:"#0a180a", border:"1px solid rgba(134,197,82,.25)", borderRadius:20, padding:36, width:"100%", maxWidth:440, position:"relative" }}>
        <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"linear-gradient(90deg,transparent,rgba(134,197,82,.5),transparent)", borderRadius:"20px 20px 0 0" }}/>
        <div style={{ fontSize:28, marginBottom:8, textAlign:"center" }}>🌾</div>
        <h2 style={{ fontSize:20, fontWeight:800, color:"#f4faf4", textAlign:"center", marginBottom:6, fontFamily:"'Plus Jakarta Sans',sans-serif" }}>{t.login_title}</h2>
        <p style={{ fontSize:13, color:"rgba(200,220,200,.4)", textAlign:"center", marginBottom:24 }}>{t.login_sub}</p>

        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          {[[t.name_label,"name","text","Ramesh Patil"],[t.email_label,"email","email","ramesh@email.com"]].map(([label,key,type,ph]) => (
            <div key={key}>
              <label style={{ display:"block", fontSize:11, fontWeight:700, color:"rgba(134,197,82,.45)", letterSpacing:".12em", textTransform:"uppercase", marginBottom:6 }}>{label}</label>
              <input type={type} value={form[key]} onChange={e=>set(key)(e.target.value)} placeholder={ph}
                style={{ width:"100%", padding:"11px 14px", borderRadius:10, border:"1.5px solid rgba(134,197,82,.15)", background:"rgba(255,255,255,.03)", color:"#e8f0e8", fontSize:14, outline:"none", fontFamily:"'Plus Jakarta Sans',sans-serif" }}/>
            </div>
          ))}
          <div>
            <label style={{ display:"block", fontSize:11, fontWeight:700, color:"rgba(134,197,82,.45)", letterSpacing:".12em", textTransform:"uppercase", marginBottom:6 }}>{t.state_label}</label>
            <select value={form.state} onChange={e=>set("state")(e.target.value)}
              style={{ width:"100%", padding:"11px 14px", borderRadius:10, border:"1.5px solid rgba(134,197,82,.15)", background:"#0a180a", color: form.state?"#e8f0e8":"rgba(134,197,82,.35)", fontSize:14, outline:"none", fontFamily:"'Plus Jakarta Sans',sans-serif" }}>
              <option value="">{t.state_label}…</option>
              {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display:"block", fontSize:11, fontWeight:700, color:"rgba(134,197,82,.45)", letterSpacing:".12em", textTransform:"uppercase", marginBottom:6 }}>{t.district_label}</label>
            <input type="text" value={form.district} onChange={e=>set("district")(e.target.value)} placeholder="e.g. Pune, Nashik"
              style={{ width:"100%", padding:"11px 14px", borderRadius:10, border:"1.5px solid rgba(134,197,82,.15)", background:"rgba(255,255,255,.03)", color:"#e8f0e8", fontSize:14, outline:"none", fontFamily:"'Plus Jakarta Sans',sans-serif" }}/>
          </div>
        </div>

        <motion.button onClick={save} disabled={saving || !form.name || !form.email || !form.state || !form.district}
          whileHover={{ boxShadow:"0 0 30px rgba(134,197,82,.4)" }} whileTap={{ scale:.97 }}
          style={{ width:"100%", marginTop:20, padding:"14px", borderRadius:10, border:"none",
            background: (!form.name||!form.email||!form.state||!form.district) ? "rgba(134,197,82,.1)" : "linear-gradient(135deg,#1a5c08,#86c552)",
            color: (!form.name||!form.email||!form.state||!form.district) ? "rgba(134,197,82,.3)" : "#fff",
            fontSize:14, fontWeight:700, cursor:"pointer", fontFamily:"'Plus Jakarta Sans',sans-serif" }}>
          {saving ? "Saving…" : t.get_started + " →"}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

// ── Nav glow button ───────────────────────────────────────────────────────────
function NavGlowBtn({ children, onClick, active, cta }) {
  const ref = useRef(null);
  const [pos, setPos] = useState({x:"50%",y:"50%"});
  const [hov, setHov] = useState(false);
  return (
    <motion.button ref={ref}
      onClick={onClick}
      onMouseMove={e => { const r=ref.current.getBoundingClientRect(); setPos({x:e.clientX-r.left,y:e.clientY-r.top}); setHov(true); }}
      onMouseLeave={() => setHov(false)}
      whileHover={{ scale:1.05 }}
      whileTap={{ scale:.94 }}
      style={{
        position:"relative", overflow:"hidden",
        padding: cta ? "10px 22px" : "9px 18px",
        marginLeft: cta ? 8 : 0,
        borderRadius:8, border:"none",
        background: cta ? "linear-gradient(135deg,#1a5c08,#86c552)" : "transparent",
        color: cta ? "#fff" : active ? "#86c552" : "rgba(255,255,255,.45)",
        fontSize:13, fontWeight:700, cursor:"pointer",
        fontFamily:"'Plus Jakarta Sans',sans-serif", letterSpacing:".02em",
        boxShadow: cta ? "0 4px 18px rgba(134,197,82,.28)" : "none",
        transition:"color .2s",
      }}>
      <div style={{
        position:"absolute", pointerEvents:"none",
        left:pos.x, top:pos.y, transform:"translate(-50%,-50%)",
        width:80, height:80, borderRadius:"50%",
        background:"radial-gradient(circle,rgba(255,255,255,.2) 0%,transparent 65%)",
        opacity: hov ? 1 : 0, transition:"opacity .25s",
      }}/>
      <span style={{ position:"relative", zIndex:1 }}>{children}</span>
    </motion.button>
  );
}

// ── Nav ───────────────────────────────────────────────────────────────────────
function Nav({ refs, lang, setLang, onProfile, t }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", h);
    return () => window.removeEventListener("scroll", h);
  }, []);
  const go = key => refs[key]?.current?.scrollIntoView({ behavior:"smooth", block:"start" });

  return (
    <motion.nav initial={{ y:-72, opacity:0 }} animate={{ y:0, opacity:1 }} transition={{ duration:.7, ease:[.22,1,.36,1] }}
      style={{ position:"fixed", top:0, left:0, right:0, zIndex:1000, padding:"0 48px", height:70,
        display:"flex", alignItems:"center", justifyContent:"space-between",
        background: scrolled ? "rgba(3,8,3,.88)" : "transparent",
        backdropFilter: scrolled ? "blur(24px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(134,197,82,.07)" : "none",
        transition:"all .4s" }}>

      <div style={{ display:"flex", alignItems:"center", gap:12 }}>
        <motion.div whileHover={{ scale:1.08, rotate:8 }} transition={{ type:"spring", stiffness:300 }}
          style={{ width:36, height:36, borderRadius:9, background:"linear-gradient(135deg,#1a4a0a,#86c552)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, boxShadow:"0 4px 18px rgba(134,197,82,.3)" }}>
          🌾
        </motion.div>
        <div>
          <div style={{ fontSize:16, fontWeight:800, color:"#fff", fontFamily:"'Plus Jakarta Sans',sans-serif", lineHeight:1 }}>{t?.brand||"CropSense"}</div>
          <div style={{ fontSize:9, color:"rgba(134,197,82,.55)", letterSpacing:".18em", textTransform:"uppercase", fontWeight:700 }}>{t?.tagline||"AI Agriculture"}</div>
        </div>
      </div>

      <div style={{ display:"flex", gap:4, alignItems:"center" }}>
        <LangSwitcher lang={lang} setLang={setLang}/>
        {[[t?.nav_p||"Platform","platform"],[t?.nav_pr||"Process","process"],[t?.nav_a||"Analyse","analyse"]].map(([label, key]) => (
          <NavGlowBtn key={key} onClick={() => go(key)} active={key==="analyse"}>
            {label}
          </NavGlowBtn>
        ))}
        <NavGlowBtn onClick={onProfile} cta>
          {t?.get_started||"Get Started"}
        </NavGlowBtn>
      </div>
    </motion.nav>
  );
}

// ── MAIN ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [lang,      setLang]      = useState("en");
  const [user,      setUser]      = useState(null);
  const [showLogin, setShowLogin] = useState(true);
  const [soilType,  setSoilType]  = useState("");
  const [form,      setForm]      = useState({ nitrogen:"", phosphorus:"", potassium:"", ph:"", temperature:"", humidity:"", rainfall:"", location:"" });
  const [loading,   setLoading]   = useState(false);
  const [result,    setResult]    = useState(null);
  const [error,     setError]     = useState("");
  const [autoFetch, setAutoFetch] = useState(false);
  const t = T[lang];

  const refs = {
    platform: useRef(null),
    process:  useRef(null),
    analyse:  useRef(null),
    result:   useRef(null),
  };

  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0,700], [0,-120]);

  // auto-fetch weather + reverse geocode location
  useEffect(() => {
    if (!navigator.geolocation) return;
    setAutoFetch(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          // Weather
          const wr = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}&current_weather=true&hourly=relativehumidity_2m,precipitation`);
          const wd = await wr.json();
          // Reverse geocode via our backend
          const gr = await fetch(`http://localhost:5000/api/geocode?lat=${coords.latitude}&lon=${coords.longitude}`);
          const gd = await gr.json();
          const locationStr = [gd.city, gd.district, gd.state].filter(Boolean).join(", ");
          setForm(f => ({
            ...f,
            temperature: wd.current_weather?.temperature ?? "",
            humidity:    wd.hourly?.relativehumidity_2m?.[0] ?? "",
            rainfall:    wd.hourly?.precipitation?.[0]       ?? "",
            location:    locationStr || f.location,
          }));
        } catch (_) {}
        setAutoFetch(false);
      },
      () => setAutoFetch(false)
    );
  }, []);

  const handleSoil = val => {
    setSoilType(val);
    if (val && SOIL_PRESETS[val]) {
      const { n, p, k } = SOIL_PRESETS[val];
      setForm(f => ({ ...f, nitrogen:n, phosphorus:p, potassium:k }));
    }
  };

  const set = k => v => setForm(f => ({ ...f, [k]:v }));

  const submit = async () => {
    const { nitrogen, phosphorus, potassium, ph, temperature, humidity, rainfall } = form;
    if ([nitrogen,phosphorus,potassium,ph,temperature,humidity,rainfall].some(v => v === "")) {
      setError(lang==="mr"?"कृपया सर्व आवश्यक फील्ड भरा.":lang==="hi"?"कृपया सभी आवश्यक फ़ील्ड भरें।":"Please fill in all required fields.");
      return;
    }
    setError(""); setResult(null); setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/recommend", {
        method:"POST", headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({
          nitrogen:+nitrogen, phosphorus:+phosphorus, potassium:+potassium,
          temperature:+temperature, humidity:+humidity, ph:+ph,
          rainfall:+rainfall, location:form.location,
          name:user?.name, state:user?.state, district:user?.district,
        }),
      });
      if (!res.ok) throw new Error();
      setResult(await res.json());
      setTimeout(() => refs.result.current?.scrollIntoView({ behavior:"smooth", block:"start" }), 120);
    } catch {
      setError(lang==="mr"?"बॅकएंड सुरू नाही → cd backend → node server.js":
               lang==="hi"?"बैकएंड नहीं चल रहा → cd backend → node server.js":
               "Backend not running → cd backend → node server.js");
    } finally { setLoading(false); }
  };

  const confColor = c => c >= 80 ? "#86c552" : c >= 50 ? "#f0a500" : "#e05555";

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Fraunces:ital,opsz,wght@0,9..144,700;0,9..144,900;1,9..144,700&display=swap');
        * { box-sizing:border-box; margin:0; padding:0; }
        html, body { background:#030803; color:#c8dcc8; font-family:'Plus Jakarta Sans',sans-serif; overflow-x:hidden; scroll-behavior:smooth; }
        .serif { font-family:'Fraunces',serif; }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance:none; }
        input::placeholder, textarea::placeholder { color:#2a4a2a; }
        select option { background:#0a180a; color:#c8dcc8; }
        ::-webkit-scrollbar { width:4px; }
        ::-webkit-scrollbar-thumb { background:linear-gradient(#86c552,#2e7d32); border-radius:99px; }
        .card-glow {
          position:absolute; pointer-events:none; z-index:0;
          left:var(--gx,50%); top:var(--gy,50%);
          transform:translate(-50%,-50%);
          width:320px; height:320px; border-radius:50%;
          background:radial-gradient(circle,rgba(134,197,82,.1) 0%,transparent 60%);
          opacity:0; transition:opacity .4s;
        }
        [style*="--gx"]:hover .card-glow { opacity:1; }
        @keyframes glowPulse { 0%,100%{box-shadow:0 0 0 0 rgba(134,197,82,0)} 50%{box-shadow:0 0 20px 4px rgba(134,197,82,.3)} }
      `}</style>

      <CursorGlow/>
      <AnimatePresence>
        {showLogin && <LoginModal lang={lang} existing={user} onSave={u => { setUser(u); setShowLogin(false); }}/>}
      </AnimatePresence>
      <Nav refs={refs} lang={lang} setLang={setLang} onProfile={() => setShowLogin(true)} t={t}/>

      {/* ── HERO ─────────────────────────────────────────────────── */}
      <section style={{ minHeight:"100vh", background:"#030803", position:"relative", display:"flex", alignItems:"center", overflow:"hidden" }}>
        <ParticleField/>

        {/* hero glow */}
        <div style={{ position:"absolute", top:"-15%", left:"50%", transform:"translateX(-50%)", width:"100vw", height:"75vh", background:"radial-gradient(ellipse 70% 55% at 50% 0%,rgba(134,197,82,.1) 0%,transparent 68%)", zIndex:1, pointerEvents:"none" }}/>

        {/* scan line */}
        <motion.div animate={{ y:["-5vh","105vh"] }} transition={{ duration:7, repeat:Infinity, ease:"linear", repeatDelay:5 }}
          style={{ position:"absolute", left:0, right:0, height:1, background:"linear-gradient(90deg,transparent,rgba(134,197,82,.18),transparent)", zIndex:2, pointerEvents:"none" }}/>

        <motion.div style={{ y:heroY, position:"relative", zIndex:3, width:"100%", maxWidth:1200, margin:"0 auto",
          padding:"140px 48px 80px", display:"grid", gridTemplateColumns:"1fr 1fr", gap:80, alignItems:"center" }}>

          {/* Left */}
          <motion.div initial="hidden" animate="show" variants={{ hidden:{}, show:{ transition:{ staggerChildren:.13, delayChildren:.2 } } }}>

            {/* badge */}
            <motion.div variants={{ hidden:{opacity:0,y:16}, show:{opacity:1,y:0} }}
              style={{ display:"inline-flex", alignItems:"center", gap:8, background:"rgba(134,197,82,.07)", border:"1px solid rgba(134,197,82,.22)", borderRadius:99, padding:"8px 20px", marginBottom:26 }}>
              <motion.div animate={{ scale:[1,1.5,1], opacity:[.6,1,.6] }} transition={{ duration:1.6, repeat:Infinity }}
                style={{ width:7, height:7, borderRadius:"50%", background:"#86c552", boxShadow:"0 0 8px #86c552" }}/>
              <span style={{ fontSize:12, fontWeight:600, color:"rgba(134,197,82,.85)", letterSpacing:".12em", textTransform:"uppercase" }}>
                {lang==='mr'?'अचूक शेती · AI द्वारे':lang==='hi'?'सटीक कृषि · AI द्वारा':'Precision Agriculture · Powered by AI'}
              </span>
            </motion.div>

            {/* heading */}
            <motion.h1 variants={{ hidden:{opacity:0,y:28}, show:{opacity:1,y:0,transition:{duration:.8,ease:[.22,1,.36,1]}} }}
              className="serif"
              style={{ fontSize:"clamp(40px,5.5vw,68px)", color:"#f4faf4", lineHeight:1.06, marginBottom:22, fontWeight:900 }}>
              {t?.hero_title||'The Future of'}<br/>
              <GradText>{t?.hero_gradient||'Crop Intelligence'}</GradText><br/>
              {t?.hero_end||'is Here'}
            </motion.h1>

            {/* sub */}
            <motion.p variants={{ hidden:{opacity:0,y:20}, show:{opacity:1,y:0,transition:{duration:.7}} }}
              style={{ color:"rgba(200,220,200,.5)", fontSize:16, lineHeight:1.9, marginBottom:38, maxWidth:460, fontWeight:400 }}>
              {t?.hero_sub||'Input soil chemistry and climate data.'}
            </motion.p>

            {/* CTAs */}
            <motion.div variants={{ hidden:{opacity:0,y:16}, show:{opacity:1,y:0} }} style={{ display:"flex", gap:14, flexWrap:"wrap", marginBottom:52 }}>
              <GlowBtn primary onClick={() => refs.analyse.current?.scrollIntoView({ behavior:"smooth", block:"start" })}>
                {t?.analyse_btn||'Analyse My Field →'}
              </GlowBtn>
              <GlowBtn onClick={() => refs.process.current?.scrollIntoView({ behavior:"smooth", block:"start" })}>
                {t?.how_btn||'How It Works ↓'}
              </GlowBtn>
            </motion.div>

            {/* Stats */}
            <motion.div variants={{ hidden:{opacity:0}, show:{opacity:1,transition:{delay:.7}} }}
              style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", paddingTop:28, borderTop:"1px solid rgba(134,197,82,.09)" }}>
              {[{v:"22+",l:"Crop Varieties"},{v:"95%",l:"ML Accuracy"},{v:"7",l:"Parameters"},{v:"<1s",l:"Response"}].map((s,i) => (
                <motion.div key={i} initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ delay:.8+i*.1 }}
                  style={{ paddingRight:16, borderRight: i<3 ? "1px solid rgba(134,197,82,.08)" : "none" }}>
                  <div style={{ fontSize:"clamp(22px,3vw,34px)", fontWeight:800, color:"#f4faf4", lineHeight:1, marginBottom:5 }}>{s.v}</div>
                  <div style={{ fontSize:11, color:"rgba(134,197,82,.4)", fontWeight:600, letterSpacing:".07em", textTransform:"uppercase" }}>{s.l}</div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>

          {/* Right – hero visual */}
          <motion.div initial={{ opacity:0, x:48 }} animate={{ opacity:1, x:0 }} transition={{ duration:1, ease:[.22,1,.36,1], delay:.35 }}
            style={{ display:"flex", alignItems:"center", justifyContent:"center" }}>
            <HeroVisual/>
          </motion.div>
        </motion.div>

        {/* fade to black at bottom */}
        <div style={{ position:"absolute", bottom:0, left:0, right:0, height:150, background:"linear-gradient(transparent,#030803)", zIndex:4, pointerEvents:"none" }}/>
      </section>

      {/* ── PLATFORM ─────────────────────────────────────────────── */}
      <section ref={refs.platform} style={{ padding:"130px 48px", background:"#030803", position:"relative" }}>
        <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"linear-gradient(90deg,transparent,rgba(134,197,82,.18),transparent)" }}/>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>

          <motion.div initial={{ opacity:0, y:28 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ duration:.7 }} style={{ marginBottom:72 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:20 }}>
              <div style={{ width:24, height:1.5, background:"#86c552" }}/>
              <span style={{ fontSize:11, fontWeight:700, letterSpacing:".18em", textTransform:"uppercase", color:"#86c552" }}>Platform Capabilities</span>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20, alignItems:"end" }}>
              <h2 className="serif" style={{ fontSize:"clamp(30px,4vw,50px)", color:"#f4faf4", fontWeight:900, lineHeight:1.1 }}>
                Enterprise-Grade<br/><GradText>Agronomic Intelligence</GradText>
              </h2>
              <p style={{ color:"rgba(200,220,200,.4)", fontSize:15, lineHeight:1.85, fontWeight:400 }}>
                Built for precision farmers, agri-tech companies, and agricultural consultants who need reliable, data-backed decisions.
              </p>
            </div>
          </motion.div>

          <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:1, border:"1px solid rgba(134,197,82,.08)", borderRadius:16, overflow:"hidden" }}>
            {[
              { icon:"⚗️", n:"01", t:"Soil Composition Engine",    d:"Processes N, P, K ratios and pH with domain-specific range validation. 6 soil type presets for rapid deployment." },
              { icon:"🌦", n:"02", t:"Real-Time Climate Sync",      d:"GPS-based auto-retrieval of temperature, humidity and rainfall via Open-Meteo API. Manual override supported." },
              { icon:"🧠", n:"03", t:"ML Recommendation Engine",    d:"Exact parameter matching with 7-dimensional fuzzy logic fallback. Confidence scoring on every output." },
              { icon:"📊", n:"04", t:"Agronomist-Grade Guidance",   d:"Expert cultivation tips validated by agricultural literature, specific to each of the 22 supported crop varieties." },
            ].map((f, i) => (
              <motion.div key={i}
                initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true, margin:"-30px" }} transition={{ duration:.6, delay:i*.08 }}
                whileHover={{ background:"rgba(134,197,82,.04)" }}
                onMouseMove={e => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty("--gx", e.clientX - r.left + "px");
                  e.currentTarget.style.setProperty("--gy", e.clientY - r.top  + "px");
                }}
                style={{ padding:"44px 38px", background:"rgba(255,255,255,.015)",
                  borderRight: i%2===0 ? "1px solid rgba(134,197,82,.08)" : "none",
                  borderBottom: i<2    ? "1px solid rgba(134,197,82,.08)" : "none",
                  position:"relative", overflow:"hidden", transition:"background .3s",
                  "--gx":"50%","--gy":"50%" }}>
                <div className="card-glow"/>
                <div style={{ position:"absolute", top:20, right:24, fontSize:52, fontWeight:900, color:"rgba(134,197,82,.045)", fontFamily:"'Plus Jakarta Sans',sans-serif", lineHeight:1 }}>{f.n}</div>
                <motion.div whileHover={{ scale:1.12, rotate:6 }} style={{ fontSize:30, marginBottom:20, display:"inline-block" }}>{f.icon}</motion.div>
                <h3 style={{ fontSize:17, fontWeight:700, color:"#d4ecd4", marginBottom:12, lineHeight:1.3 }}>{f.t}</h3>
                <p style={{ fontSize:13, color:"rgba(200,220,200,.38)", lineHeight:1.82, fontWeight:400 }}>{f.d}</p>
                <motion.div initial={{ width:0 }} whileInView={{ width:"28%" }} viewport={{ once:true }} transition={{ duration:1, delay:.25+i*.07 }}
                  style={{ height:1.5, background:"linear-gradient(90deg,#86c552,transparent)", position:"absolute", bottom:0, left:38 }}/>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PROCESS ──────────────────────────────────────────────── */}
      <section ref={refs.process} style={{ padding:"130px 48px", background:"#040c04", position:"relative" }}>
        <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"linear-gradient(90deg,transparent,rgba(134,197,82,.14),transparent)" }}/>
        <div style={{ maxWidth:1200, margin:"0 auto" }}>
          <motion.div initial={{ opacity:0, y:24 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ duration:.7 }} style={{ textAlign:"center", marginBottom:72 }}>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10, marginBottom:18 }}>
              <div style={{ width:24, height:1.5, background:"#86c552" }}/>
              <span style={{ fontSize:11, fontWeight:700, letterSpacing:".18em", textTransform:"uppercase", color:"#86c552" }}>How It Works</span>
              <div style={{ width:24, height:1.5, background:"#86c552" }}/>
            </div>
            <h2 className="serif" style={{ fontSize:"clamp(30px,4vw,50px)", color:"#f4faf4", fontWeight:900, lineHeight:1.1 }}>
              From Parameters to<br/><GradText>Precision Insights</GradText>
            </h2>
          </motion.div>

          <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:2 }}>
            {[
              { n:"01", icon:"📊", t:"Data Input",      d:"Enter 4 soil metrics and 3 climate variables. GPS auto-fills weather. Soil type presets fill NPK values instantly." },
              { n:"02", icon:"⚙️", t:"ML Processing",   d:"Exact matching against 22 crop profiles, with 7-dimensional fuzzy scoring fallback for edge cases and unusual parameters." },
              { n:"03", icon:"📋", t:"Actionable Output",d:"Crop name, confidence percentage, and 4 expert cultivation tips delivered in under one second." },
            ].map((s, i) => (
              <motion.div key={i}
                initial={{ opacity:0, y:30 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true, margin:"-30px" }} transition={{ duration:.65, delay:i*.12 }}
                whileHover={{ y:-6, borderColor:"rgba(134,197,82,.28)" }}
                onMouseMove={e => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty("--gx", e.clientX - r.left + "px");
                  e.currentTarget.style.setProperty("--gy", e.clientY - r.top  + "px");
                }}
                style={{ padding:"42px 34px", background:"rgba(255,255,255,.02)", border:"1px solid rgba(134,197,82,.1)",
                  borderRadius: i===0?"14px 4px 4px 4px": i===2?"4px 14px 4px 4px":"4px",
                  transition:"all .3s", position:"relative", overflow:"hidden",
                  "--gx":"50%","--gy":"50%" }}>
                <div className="card-glow"/>
                <div style={{ position:"absolute", inset:0, background:"radial-gradient(ellipse 60% 40% at 50% 0%,rgba(134,197,82,.035),transparent)", pointerEvents:"none" }}/>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:24 }}>
                  <div style={{ width:50, height:50, borderRadius:12, background:"rgba(134,197,82,.07)", border:"1px solid rgba(134,197,82,.16)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:22 }}>{s.icon}</div>
                  <span style={{ fontSize:40, fontWeight:900, color:"rgba(134,197,82,.07)", fontFamily:"'Plus Jakarta Sans',sans-serif" }}>{s.n}</span>
                </div>
                <h3 style={{ fontSize:19, fontWeight:700, color:"#d4ecd4", marginBottom:12 }}>{s.t}</h3>
                <p style={{ fontSize:13, color:"rgba(200,220,200,.38)", lineHeight:1.82, fontWeight:400 }}>{s.d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ANALYSER ─────────────────────────────────────────────── */}
      <section ref={refs.analyse} style={{ padding:"130px 48px", background:"#030803", position:"relative" }}>
        <div style={{ position:"absolute", top:0, left:0, right:0, height:1, background:"linear-gradient(90deg,transparent,rgba(134,197,82,.14),transparent)" }}/>
        <div style={{ position:"absolute", left:"50%", top:"20%", transform:"translateX(-50%)", width:"60vw", height:"50vh", background:"radial-gradient(ellipse,rgba(134,197,82,.035) 0%,transparent 70%)", pointerEvents:"none" }}/>

        <div style={{ maxWidth:760, margin:"0 auto", position:"relative", zIndex:2 }}>
          <motion.div initial={{ opacity:0, y:24 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ duration:.7 }} style={{ marginBottom:52 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:18 }}>
              <div style={{ width:24, height:1.5, background:"#86c552" }}/>
              <span style={{ fontSize:11, fontWeight:700, letterSpacing:".18em", textTransform:"uppercase", color:"#86c552" }}>Field Analyser</span>
            </div>
            <h2 className="serif" style={{ fontSize:"clamp(28px,4vw,46px)", color:"#f4faf4", fontWeight:900, lineHeight:1.12, marginBottom:12 }}>
              Analyse Your Field
            </h2>
            <p style={{ color:"rgba(200,220,200,.38)", fontSize:15, lineHeight:1.82, fontWeight:400 }}>
              Enter your soil composition and climate parameters for an instant AI recommendation.
            </p>
          </motion.div>

          {/* Soil type */}
          <GlowCard delay={0}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:22 }}>
              <div style={{ width:34, height:34, borderRadius:9, background:"rgba(134,197,82,.08)", border:"1px solid rgba(134,197,82,.18)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:17 }}>🗺️</div>
  {t.soil_label && <span style={{ fontSize:12, fontWeight:700, color:"rgba(134,197,82,.6)", letterSpacing:".1em", textTransform:"uppercase" }}>{t.soil_label}</span>}
            </div>
            <label style={{ display:"block", fontSize:11, fontWeight:700, letterSpacing:".13em", textTransform:"uppercase", color:"rgba(134,197,82,.38)", marginBottom:8 }}>
              Soil Type — Auto-fills NPK
            </label>
            <select value={soilType} onChange={e => handleSoil(e.target.value)}
              style={{ width:"100%", padding:"13px 18px", borderRadius:10, border:"1.5px solid rgba(134,197,82,.1)", background:"rgba(255,255,255,.025)", color:"#c8dcc8", fontSize:14, outline:"none", fontFamily:"'Plus Jakarta Sans',sans-serif", fontWeight:500 }}>
              {Object.entries(SOIL_PRESETS).map(([k,v]) => <option key={k} value={k}>{v[lang]||v.en}</option>)}
            </select>
            {soilType && SOIL_PRESETS[soilType] && (
              <motion.div initial={{opacity:0,y:-6}} animate={{opacity:1,y:0}} style={{ marginTop:10, padding:"10px 14px", borderRadius:9, background:"rgba(134,197,82,.06)", border:"1px solid rgba(134,197,82,.12)", fontSize:12, color:"rgba(134,197,82,.75)", lineHeight:1.6 }}>
                ℹ️ {SOIL_PRESETS[soilType][`desc_${lang}`] || SOIL_PRESETS[soilType].desc_en}
              </motion.div>
            )}
          </GlowCard>

          {/* Nutrients */}
          <GlowCard delay={0.05}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:22 }}>
              <div style={{ width:34, height:34, borderRadius:9, background:"rgba(134,197,82,.08)", border:"1px solid rgba(134,197,82,.18)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:17 }}>⚗️</div>
  {t.nutrients_label && <span style={{ fontSize:12, fontWeight:700, color:"rgba(134,197,82,.6)", letterSpacing:".1em", textTransform:"uppercase" }}>{t.nutrients_label}</span>}
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:16 }}>
              <Field label="Nitrogen"   id="n"  value={form.nitrogen}   onChange={set("nitrogen")}   placeholder="0 – 300" min={0} max={300} unit="kg/ha"/>
              <Field label="Phosphorus" id="p"  value={form.phosphorus} onChange={set("phosphorus")} placeholder="0 – 150" min={0} max={150} unit="kg/ha"/>
              <Field label="Potassium"  id="k"  value={form.potassium}  onChange={set("potassium")}  placeholder="0 – 210" min={0} max={210} unit="kg/ha"/>
              <Field label="pH"         id="ph" value={form.ph}         onChange={set("ph")}         placeholder="0 – 14"  step=".1" min={0} max={14} unit="pH"/>
            </div>
          </GlowCard>

          {/* Climate */}
          <GlowCard delay={0.1}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:22 }}>
              <div style={{ width:34, height:34, borderRadius:9, background:"rgba(134,197,82,.08)", border:"1px solid rgba(134,197,82,.18)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:17 }}>🌤</div>
  {t.climate_label && <span style={{ fontSize:12, fontWeight:700, color:"rgba(134,197,82,.6)", letterSpacing:".1em", textTransform:"uppercase" }}>{t.climate_label}</span>}
            </div>
            <AnimatePresence>
              {autoFetch && (
                <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }} exit={{ opacity:0, height:0 }} style={{ marginBottom:14, display:"flex", alignItems:"center", gap:8, overflow:"hidden" }}>
                  <motion.div animate={{ scale:[1,1.4,1] }} transition={{ duration:.9, repeat:Infinity }} style={{ width:6, height:6, borderRadius:"50%", background:"#86c552" }}/>
                  <span style={{ fontSize:12, color:"#86c552", fontWeight:600, letterSpacing:".08em" }}>{t.location_fetching}</span>
                </motion.div>
              )}
            </AnimatePresence>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:16 }}>
              <Field label="Temperature" id="temp" value={form.temperature} onChange={set("temperature")} placeholder="–10 to 55" step=".1" unit="°C"/>
              <Field label="Humidity"    id="hum"  value={form.humidity}    onChange={set("humidity")}    placeholder="0 – 100"    unit="%"/>
              <Field label="Rainfall"    id="rain" value={form.rainfall}    onChange={set("rainfall")}    placeholder="0 – 500"    step=".1" unit="mm"/>
              <Field label="Location"    id="loc"  type="text" value={form.location} onChange={set("location")} placeholder="City, Region"/>
            </div>
          </GlowCard>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div key="err" initial={{ opacity:0, y:-10, scale:.97 }} animate={{ opacity:1, y:0, scale:1 }} exit={{ opacity:0 }}
                style={{ background:"rgba(224,85,85,.06)", border:"1px solid rgba(224,85,85,.22)", borderRadius:12, padding:"14px 20px", marginBottom:14, display:"flex", gap:10, alignItems:"flex-start" }}>
                <span style={{ color:"#e05555", fontSize:16 }}>⚠</span>
                <p style={{ color:"rgba(224,150,150,.8)", fontSize:13, fontWeight:500, lineHeight:1.55 }}>{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit */}
          <motion.div initial={{ opacity:0, y:16 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ duration:.6 }}>
            <GlowBtn primary fullWidth onClick={loading ? undefined : submit}>
              {loading
                ? <><motion.span animate={{ rotate:360 }} transition={{ duration:.9, repeat:Infinity, ease:"linear" }}>◌</motion.span> {t.processing||"Processing…"}</>
: (t.analyse_cta||"Analyse & Recommend →")}
            </GlowBtn>
          </motion.div>

          {loading && <Spinner/>}

          {/* ── RESULT DSS ── */}
          <AnimatePresence>
            {result && !loading && (
              <motion.div ref={refs.result} key="result"
                initial={{ opacity:0, y:32, scale:.97 }} animate={{ opacity:1, y:0, scale:1 }}
                exit={{ opacity:0, y:12 }} transition={{ type:"spring", stiffness:160, damping:18 }}
                style={{ marginTop:36 }}>

                {/* ── Hero banner ── */}
                <div style={{ padding:"48px 36px 36px", background:"linear-gradient(145deg,#081e06,#0f3a0a)", border:"1px solid rgba(134,197,82,.2)", borderRadius:"20px 20px 0 0", textAlign:"center", position:"relative", overflow:"hidden" }}>
                  <div style={{ position:"absolute", inset:0, backgroundImage:"linear-gradient(rgba(134,197,82,.03) 1px,transparent 1px),linear-gradient(90deg,rgba(134,197,82,.03) 1px,transparent 1px)", backgroundSize:"28px 28px" }}/>
                  <div style={{ position:"absolute", inset:0, background:"radial-gradient(ellipse 55% 45% at 50% 50%,rgba(134,197,82,.08),transparent)" }}/>
                  <motion.div initial={{ scale:0, rotate:-20 }} animate={{ scale:1, rotate:0 }} transition={{ type:"spring", stiffness:200, damping:14, delay:.1 }}
                    style={{ marginBottom:14, position:"relative", display:"flex", justifyContent:"center" }}>
                    {getCropImage(result.recommended_crop) ? (
                      <img src={getCropImage(result.recommended_crop)} alt={result.recommended_crop}
                        onError={e => { e.target.style.display="none"; e.target.nextSibling.style.display="flex"; }}
                        style={{ width:120, height:120, borderRadius:16, objectFit:"cover", filter:"drop-shadow(0 8px 24px rgba(0,0,0,.55))" }}/>
                    ) : null}
                    <div style={{ fontSize:88, lineHeight:1, display: getCropImage(result.recommended_crop) ? "none" : "flex" }}>
                      {getCropEmoji(result.recommended_crop)}
                    </div>
                  </motion.div>
                  <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:.25 }}>
                    <p style={{ color:"rgba(134,197,82,.55)", fontSize:10, letterSpacing:".24em", textTransform:"uppercase", marginBottom:8, fontWeight:700 }}>AI Recommended Crop</p>
                    <h3 className="serif" style={{ color:"#f4faf4", fontSize:"clamp(32px,5vw,48px)", fontWeight:900, textTransform:"capitalize", marginBottom:16 }}>
                      {result.recommended_crop}
                    </h3>
                    {/* confidence bar */}
                    <div style={{ maxWidth:320, margin:"0 auto" }}>
                      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                        <span style={{ fontSize:11, color:"rgba(134,197,82,.5)", fontWeight:700, letterSpacing:".1em", textTransform:"uppercase" }}>Confidence</span>
                        <span style={{ fontSize:18, fontWeight:900, color:confColor(result.confidence) }}>{result.confidence}%</span>
                      </div>
                      <div style={{ height:4, background:"rgba(255,255,255,.08)", borderRadius:99, overflow:"hidden" }}>
                        <motion.div initial={{ width:0 }} animate={{ width:`${result.confidence}%` }} transition={{ duration:1.4, ease:[.22,1,.36,1], delay:.4 }}
                          style={{ height:"100%", borderRadius:99, background:`linear-gradient(90deg,${confColor(result.confidence)}55,${confColor(result.confidence)})` }}/>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* ── Top 3 crops ── */}
                {result.top_crops?.length > 0 && (
                  <div style={{ padding:"20px 28px", background:"rgba(255,255,255,.015)", borderLeft:"1px solid rgba(134,197,82,.12)", borderRight:"1px solid rgba(134,197,82,.12)", borderTop:"1px solid rgba(134,197,82,.08)" }}>
                    <p style={{ fontSize:10, fontWeight:700, color:"rgba(134,197,82,.45)", textTransform:"uppercase", letterSpacing:".16em", marginBottom:14 }}>— Top 3 Crop Rankings</p>
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10 }}>
                      {result.top_crops.map((c, i) => (
                        <motion.div key={i} initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ delay:.1+i*.1 }}
                          style={{ background: i===0 ? "rgba(134,197,82,.1)" : "rgba(255,255,255,.02)", border:`1px solid ${i===0 ? "rgba(134,197,82,.35)" : "rgba(134,197,82,.08)"}`, borderRadius:12, padding:"14px 12px", textAlign:"center" }}>
                          <div style={{ fontSize:28, marginBottom:6 }}>{getCropEmoji(c.crop)}</div>
                          <div style={{ fontSize:12, fontWeight:700, color: i===0 ? "#86c552" : "rgba(200,220,200,.6)", textTransform:"capitalize", marginBottom:4 }}>{c.name}</div>
                          <div style={{ fontSize:16, fontWeight:900, color: i===0 ? "#86c552" : "rgba(134,197,82,.5)" }}>{c.confidence}%</div>
                          {i===0 && <div style={{ fontSize:9, color:"rgba(134,197,82,.5)", marginTop:2, fontWeight:700, letterSpacing:".08em" }}>BEST MATCH</div>}
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Profit Card ── */}
                {result.profit && (
                  <div style={{ padding:"22px 28px", background:"rgba(134,197,82,.04)", borderLeft:"1px solid rgba(134,197,82,.12)", borderRight:"1px solid rgba(134,197,82,.12)", borderTop:"1px solid rgba(134,197,82,.06)" }}>
                    <p style={{ fontSize:10, fontWeight:700, color:"rgba(134,197,82,.45)", textTransform:"uppercase", letterSpacing:".16em", marginBottom:14 }}>— Profit Estimation (per acre)</p>
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:10, marginBottom:12 }}>
                      {[
                        { label:t.yield||"Yield",           val: result.profit.yield_per_acre,   icon:"📦" },
                        { label:t.price||"Market Price",    val: result.profit.market_price,     icon:"💰" },
                        { label:t.gross||"Gross Revenue",   val: result.profit.gross_revenue,    icon:"📈" },
                        { label:t.net||"Est. Net Profit", val: result.profit.estimated_profit, icon:"🏆" },
                      ].map((row,i) => (
                        <motion.div key={i} initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:.3+i*.08 }}
                          style={{ background:"rgba(255,255,255,.03)", border:"1px solid rgba(134,197,82,.1)", borderRadius:10, padding:"12px 14px", display:"flex", alignItems:"center", gap:10 }}>
                          <span style={{ fontSize:18 }}>{row.icon}</span>
                          <div>
                            <div style={{ fontSize:9, color:"rgba(134,197,82,.4)", fontWeight:700, letterSpacing:".1em", textTransform:"uppercase" }}>{row.label}</div>
                            <div style={{ fontSize:14, fontWeight:800, color: i===3 ? "#86c552" : "rgba(200,220,200,.8)", marginTop:2 }}>{row.val}</div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                    <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                      {[
                        { label:"Season",   val: result.profit.best_season   },
                        { label:"Duration", val: result.profit.crop_duration  },
                        { label:"Water",    val: result.profit.water_requirement },
                      ].map((tag,i) => (
                        <span key={i} style={{ fontSize:11, background:"rgba(134,197,82,.07)", border:"1px solid rgba(134,197,82,.15)", borderRadius:99, padding:"4px 12px", color:"rgba(134,197,82,.7)", fontWeight:600 }}>
                          {tag.label}: {tag.val}
                        </span>
                      ))}
                    </div>
                    {result.profit?.price_source && (
                      <div style={{ marginTop:10, fontSize:11, color:"rgba(134,197,82,.5)", fontWeight:600 }}>
                        {result.profit.price_source}
                      </div>
                    )}
                  </div>
                )}

                {/* ── Risk Analysis ── */}
                {result.risk_level && (
                  <div style={{ padding:"22px 28px", background:"rgba(255,255,255,.012)", borderLeft:"1px solid rgba(134,197,82,.12)", borderRight:"1px solid rgba(134,197,82,.12)", borderTop:"1px solid rgba(134,197,82,.06)" }}>
                    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:14 }}>
                      <p style={{ fontSize:10, fontWeight:700, color:"rgba(134,197,82,.45)", textTransform:"uppercase", letterSpacing:".16em" }}>— Risk Analysis</p>
                      <span style={{ fontSize:12, fontWeight:800, padding:"4px 14px", borderRadius:99,
                        background: result.risk_level==="Low" ? "rgba(134,197,82,.15)" : result.risk_level==="Medium" ? "rgba(240,165,0,.12)" : "rgba(224,85,85,.12)",
                        color:       result.risk_level==="Low" ? "#86c552"             : result.risk_level==="Medium" ? "#f0a500"             : "#e05555",
                        border:     `1px solid ${result.risk_level==="Low" ? "rgba(134,197,82,.3)" : result.risk_level==="Medium" ? "rgba(240,165,0,.3)" : "rgba(224,85,85,.3)"}`,
                      }}>
                        {result.risk_level} Risk
                      </span>
                    </div>
                    {result.risks?.length > 0 ? (
                      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                        {result.risks.map((risk, i) => (
                          <motion.div key={i} initial={{ opacity:0, x:-12 }} animate={{ opacity:1, x:0 }} transition={{ delay:.1+i*.07 }}
                            style={{ fontSize:13, color:"rgba(200,220,200,.65)", padding:"10px 14px", borderRadius:9, background:"rgba(255,255,255,.02)", border:"1px solid rgba(255,255,255,.06)", lineHeight:1.55 }}>
                            {risk}
                          </motion.div>
                        ))}
                      </div>
                    ) : (
                      <p style={{ fontSize:13, color:"rgba(134,197,82,.6)", fontWeight:600 }}>✅ No significant risks detected — ideal growing conditions.</p>
                    )}
                  </div>
                )}

                {/* ── Explainable AI ── */}
                {result.explanation?.length > 0 && (
                  <div style={{ padding:"22px 28px", background:"rgba(255,255,255,.012)", borderLeft:"1px solid rgba(134,197,82,.12)", borderRight:"1px solid rgba(134,197,82,.12)", borderTop:"1px solid rgba(134,197,82,.06)" }}>
                    <p style={{ fontSize:10, fontWeight:700, color:"rgba(134,197,82,.45)", textTransform:"uppercase", letterSpacing:".16em", marginBottom:14 }}>— Why This Crop?</p>
                    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                      {result.explanation.map((exp, i) => (
                        <motion.div key={i} initial={{ opacity:0, x:-12 }} animate={{ opacity:1, x:0 }} transition={{ delay:.05+i*.06 }}
                          style={{ fontSize:13, color:"rgba(200,220,200,.65)", padding:"10px 14px", borderRadius:9, background:"rgba(255,255,255,.02)", border:"1px solid rgba(134,197,82,.07)", lineHeight:1.6 }}>
                          {exp}
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Tips ── */}
                {result.tips?.length > 0 && (
                  <div style={{ padding:"22px 28px", background:"rgba(255,255,255,.012)", borderLeft:"1px solid rgba(134,197,82,.12)", borderRight:"1px solid rgba(134,197,82,.12)", borderTop:"1px solid rgba(134,197,82,.06)" }}>
                    <p style={{ fontSize:10, fontWeight:700, color:"rgba(134,197,82,.45)", textTransform:"uppercase", letterSpacing:".16em", marginBottom:14 }}>— Expert Cultivation Tips</p>
                    <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                      {result.tips.map((tip, i) => (
                        <motion.div key={i} initial={{ opacity:0, x:-16 }} animate={{ opacity:1, x:0 }} transition={{ delay:.08+i*.07 }}
                          whileHover={{ background:"rgba(134,197,82,.05)", borderColor:"rgba(134,197,82,.25)", x:3 }}
                          style={{ display:"flex", gap:12, alignItems:"flex-start", fontSize:13, color:"rgba(200,220,200,.65)", lineHeight:1.75, padding:"12px 14px", borderRadius:10, background:"rgba(134,197,82,.02)", border:"1px solid rgba(134,197,82,.07)", transition:"all .2s", cursor:"default" }}>
                          <span style={{ minWidth:22, height:22, borderRadius:6, background:"rgba(134,197,82,.1)", border:"1px solid rgba(134,197,82,.22)", color:"#86c552", display:"flex", alignItems:"center", justifyContent:"center", fontSize:10, fontWeight:800, marginTop:1, flexShrink:0 }}>
                            {String(i+1).padStart(2,"0")}
                          </span>
                          {tip}
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Alternatives ── */}
                {result.alternatives?.length > 0 && (
                  <div style={{ padding:"20px 28px", background:"rgba(255,255,255,.01)", borderLeft:"1px solid rgba(134,197,82,.12)", borderRight:"1px solid rgba(134,197,82,.12)", borderTop:"1px solid rgba(134,197,82,.06)", borderBottom:"1px solid rgba(134,197,82,.12)", borderRadius:"0 0 20px 20px" }}>
                    <p style={{ fontSize:10, fontWeight:700, color:"rgba(134,197,82,.45)", textTransform:"uppercase", letterSpacing:".16em", marginBottom:12 }}>— Smart Alternatives</p>
                    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                      {result.alternatives.map((alt, i) => (
                        <div key={i} style={{ fontSize:13, color:"rgba(200,220,200,.5)", padding:"10px 14px", borderRadius:9, background:"rgba(255,255,255,.015)", border:"1px solid rgba(134,197,82,.06)", lineHeight:1.55 }}>{alt}</div>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ marginTop:12 }}>
                  <GlowBtn fullWidth onClick={() => { setResult(null); setError(""); }}>
                    ← New Analysis
                  </GlowBtn>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────── */}
      <footer style={{ background:"#020602", padding:"44px 48px", borderTop:"1px solid rgba(134,197,82,.06)" }}>
        <div style={{ maxWidth:1200, margin:"0 auto", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:16 }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ width:30, height:30, borderRadius:8, background:"rgba(134,197,82,.07)", border:"1px solid rgba(134,197,82,.14)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:15 }}>🌾</div>
            <span style={{ fontSize:14, fontWeight:700, color:"rgba(240,250,240,.35)", fontFamily:"'Plus Jakarta Sans',sans-serif" }}>CropSense</span>
            <span style={{ color:"rgba(134,197,82,.18)" }}>·</span>
            <span style={{ fontSize:12, color:"rgba(134,197,82,.28)", fontWeight:500 }}>AI Agriculture Platform</span>
          </div>
          <p style={{ fontSize:12, color:"rgba(200,220,200,.18)", fontWeight:400, letterSpacing:".04em" }}>
            © 2025 CropSense · Built for farmers worldwide
          </p>
        </div>
      </footer>
    </>
  );
}
