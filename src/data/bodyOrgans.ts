export type OrganId =
  | 'brain'
  | 'eyes'
  | 'heart'
  | 'lungs'
  | 'liver'
  | 'stomach'
  | 'kidneys'
  | 'spine'
  | 'biceps'
  | 'femur'
  | 'lymphatic';

export type AnatomySystemId =
  | 'skeletal'
  | 'muscular'
  | 'nervous'
  | 'cardiovascular'
  | 'respiratory'
  | 'digestive'
  | 'lymphatic'
  | 'integumentary';

export type CameraPresetId =
  | 'full'
  | 'head'
  | 'chest'
  | 'abdomen'
  | 'legs'
  | 'back'
  | 'left'
  | 'right'
  | 'top';

export interface AnatomySystemMeta {
  id: AnatomySystemId;
  labelEn: string;
  labelHi: string;
  accentHex: string;
  defaultVisible: boolean;
}

export const ANATOMY_SYSTEMS: AnatomySystemMeta[] = [
  {
    id: 'skeletal',
    labelEn: 'Skeletal',
    labelHi: 'कंकाल तंत्र',
    accentHex: '#e8dcc4',
    defaultVisible: true,
  },
  {
    id: 'muscular',
    labelEn: 'Muscular',
    labelHi: 'मांसपेशी तंत्र',
    accentHex: '#e25848',
    defaultVisible: true,
  },
  {
    id: 'nervous',
    labelEn: 'Nervous',
    labelHi: 'तंत्रिका तंत्र',
    accentHex: '#facc15',
    defaultVisible: true,
  },
  {
    id: 'cardiovascular',
    labelEn: 'Cardiovascular',
    labelHi: 'रक्त संचार तंत्र',
    accentHex: '#ef4444',
    defaultVisible: true,
  },
  {
    id: 'respiratory',
    labelEn: 'Respiratory',
    labelHi: 'श्वसन तंत्र',
    accentHex: '#2dd4bf',
    defaultVisible: true,
  },
  {
    id: 'digestive',
    labelEn: 'Digestive',
    labelHi: 'पाचन तंत्र',
    accentHex: '#fb923c',
    defaultVisible: true,
  },
  {
    id: 'lymphatic',
    labelEn: 'Lymphatic',
    labelHi: 'लसीका तंत्र',
    accentHex: '#a3e635',
    defaultVisible: true,
  },
  {
    id: 'integumentary',
    labelEn: 'Integumentary',
    labelHi: 'त्वचा आवरण',
    accentHex: '#38bdf8',
    defaultVisible: true,
  },
];

export interface OrganInfo {
  id: OrganId;
  nameEn: string;
  nameHi: string;
  labelEn: string;
  labelHi: string;
  systemId: AnatomySystemId;
  systemEn: string;
  systemHi: string;
  accentHex: string;
  cameraPreset: CameraPresetId;
  calloutSide: 'left' | 'right';
  summaryEn: string;
  summaryHi: string;
  whatItDoesEn: string[];
  whatItDoesHi: string[];
  wellnessTipsEn: string[];
  wellnessTipsHi: string[];
  aiPromptEn: string;
  aiPromptHi: string;
}

export const BODY_ORGANS: Record<OrganId, OrganInfo> = {
  brain: {
    id: 'brain',
    nameEn: 'Cerebrum (Brain)',
    nameHi: 'मस्तिष्क (सेरेब्रम)',
    labelEn: 'Cerebrum',
    labelHi: 'सेरेब्रम',
    systemId: 'nervous',
    systemEn: 'Nervous System',
    systemHi: 'तंत्रिका तंत्र',
    accentHex: '#a78bfa',
    cameraPreset: 'head',
    calloutSide: 'left',
    summaryEn:
      'Controls thoughts, memory, balance, emotions, and every nerve signal sent across your body.',
    summaryHi:
      'सोच, याददाश्त, संतुलन, भावनाओं और शरीर के हर तंत्रिका संकेत को नियंत्रित करता है।',
    whatItDoesEn: [
      'Coordinates movement, senses, heartbeat, and breathing automatically.',
      'Consolidates memories and clears daily fatigue while you sleep deeply.',
    ],
    whatItDoesHi: [
      'हर गतिविधि, संवेदना, दिल की धड़कन और सांस का संतुलन बनाए रखता है।',
      'गहरी नींद के दौरान याददाश्त मजबूत करता है और थकान दूर करता है।',
    ],
    wellnessTipsEn: [
      'Protect 7.5–9 hours of regular sleep and keep screens away 30 minutes before bed.',
      'Stay hydrated and take short 5-minute deep breathing breaks to stay calm.',
    ],
    wellnessTipsHi: [
      'रोज़ 7.5–9 घंटे की नियमित नींद लें और सोने से 30 मिनट पहले स्क्रीन बंद रखें।',
      'पर्याप्त पानी पिएं और मन शांत रखने के लिए 5 मिनट गहरी सांस लें।',
    ],
    aiPromptEn: 'How can I keep my brain sharp, rested, and stress-free every day?',
    aiPromptHi: 'रोज़ अपने दिमाग को तरोताज़ा, शांत और सक्रिय रखने के लिए क्या करें?',
  },
  eyes: {
    id: 'eyes',
    nameEn: 'Eyes & Vision',
    nameHi: 'आंखें और दृष्टि',
    labelEn: 'Eyes',
    labelHi: 'आंखें',
    systemId: 'nervous',
    systemEn: 'Sensory System',
    systemHi: 'संवेदी तंत्र',
    accentHex: '#38bdf8',
    cameraPreset: 'head',
    calloutSide: 'right',
    summaryEn:
      'Focus light into crisp visual signals so you can read, move safely, and notice colours.',
    summaryHi:
      'रोशनी को साफ़ संकेतों में बदलती हैं ताकि आप स्पष्ट देख और पढ़ सकें।',
    whatItDoesEn: [
      'Adjusts pupil size for bright sunlight or dim indoor rooms.',
      'Blinking spreads a protective tear film that prevents dryness.',
    ],
    whatItDoesHi: [
      'तेज़ धूप या कम रोशनी के अनुसार पुतली का आकार संतुलित करती हैं।',
      'पलक झपकने से आंखों में नमी बनी रहती है और सूखापन नहीं आता।',
    ],
    wellnessTipsEn: [
      'Follow the 20-20-20 rule: every 20 minutes on a screen, look 20 feet away for 20 seconds.',
      'Eat colourful foods like carrots, spinach, amla, and papaya for Vitamin A.',
    ],
    wellnessTipsHi: [
      '20-20-20 नियम अपनाएं: स्क्रीन पर हर 20 मिनट बाद 20 सेकंड के लिए दूर देखें।',
      'विटामिन A के लिए गाजर, पालक, आंवला और पपीता भोजन में शामिल करें।',
    ],
    aiPromptEn: 'What daily habits help protect eyes from screen strain and dryness?',
    aiPromptHi: 'स्क्रीन के कारण आंखों की थकान और सूखेपन से बचने के क्या उपाय हैं?',
  },
  heart: {
    id: 'heart',
    nameEn: 'Heart',
    nameHi: 'हृदय (दिल)',
    labelEn: 'Heart',
    labelHi: 'हृदय',
    systemId: 'cardiovascular',
    systemEn: 'Cardiovascular System',
    systemHi: 'रक्त संचार तंत्र',
    accentHex: '#fb7185',
    cameraPreset: 'chest',
    calloutSide: 'right',
    summaryEn:
      'A muscular four-chamber pump circulating oxygen-rich blood through arteries and veins continuously.',
    summaryHi:
      'चार कक्षों वाला मजबूत पंप जो लगातार पूरे शरीर में ऑक्सीजन युक्त रक्त पहुंचाता है।',
    whatItDoesEn: [
      'Beats roughly 60–100 times per minute at rest and speeds up naturally during exercise.',
      'Delivers oxygen and nutrients while carrying waste back for removal.',
    ],
    whatItDoesHi: [
      'आराम के समय मिनट में लगभग 60–100 बार धड़कता है और व्यायाम में गति बढ़ाता है।',
      'हर अंग तक ऑक्सीजन व पोषण पहुंचाता है और अपशिष्ट बाहर निकालने में मदद करता है।',
    ],
    wellnessTipsEn: [
      'Aim for 30+ minutes of brisk walking, cycling, or active sport most days.',
      'Limit deep-fried and overly salty snacks; choose home-cooked dal, veggies, and fruits.',
    ],
    wellnessTipsHi: [
      'सप्ताह के अधिकतर दिन 30+ मिनट तेज़ चलना, साइकिल या खेलकूद करें।',
      'अधिक तले व ज़्यादा नमक वाले स्नैक्स कम करें और घर का संतुलित भोजन खाएं।',
    ],
    aiPromptEn: 'What everyday foods and activities support a healthy heart?',
    aiPromptHi: 'दिल को स्वस्थ रखने के लिए रोज़ का सही खान-पान और व्यायाम क्या है?',
  },
  lungs: {
    id: 'lungs',
    nameEn: 'Lungs & Airways',
    nameHi: 'फेफड़े और श्वसन तंत्र',
    labelEn: 'Lungs',
    labelHi: 'फेफड़े',
    systemId: 'respiratory',
    systemEn: 'Respiratory System',
    systemHi: 'श्वसन तंत्र',
    accentHex: '#2dd4bf',
    cameraPreset: 'chest',
    calloutSide: 'left',
    summaryEn:
      'Draw fresh oxygen into the bloodstream and release carbon dioxide with every breath.',
    summaryHi:
      'हर सांस के साथ शरीर में ताज़ा ऑक्सीजन पहुंचाते हैं और कार्बन डाइऑक्साइड बाहर निकालते हैं।',
    whatItDoesEn: [
      'Expand smoothly when the diaphragm lowers during slow belly breathing.',
      'Filter dust particles through tiny airway linings before air reaches deep tissue.',
    ],
    whatItDoesHi: [
      'धीमी गहरी सांस लेने पर डायाफ्राम के साथ पूरी तरह फैलकर अधिक ऑक्सीजन देते हैं।',
      'हवा में मौजूद धूल के कणों को छानकर शरीर की रक्षा करते हैं।',
    ],
    wellnessTipsEn: [
      'Practice slow 4-4-4-4 box breathing or 4-7-8 breathing daily to relax airways and nerves.',
      'Sit upright so your ribcage has room to expand fully; avoid smoky environments.',
    ],
    wellnessTipsHi: [
      'रोज़ कुछ मिनट बॉक्स ब्रीदिंग (4-4-4-4) या 4-7-8 शांत सांस का अभ्यास करें।',
      'सीधे बैठें ताकि फेफड़ों को फैलने की पूरी जगह मिले और धुएं से दूर रहें।',
    ],
    aiPromptEn: 'How do slow breathing exercises help the lungs and calm the nervous system?',
    aiPromptHi: 'धीमी गहरी सांस के अभ्यास फेफड़ों और मन को शांत रखने में कैसे मदद करते हैं?',
  },
  biceps: {
    id: 'biceps',
    nameEn: 'Biceps Brachii',
    nameHi: 'बाइसेप्स (भुजा की मांसपेशी)',
    labelEn: 'Biceps Brachii',
    labelHi: 'बाइसेप्स',
    systemId: 'muscular',
    systemEn: 'Muscular System',
    systemHi: 'मांसपेशी तंत्र',
    accentHex: '#f87171',
    cameraPreset: 'chest',
    calloutSide: 'left',
    summaryEn:
      'A prominent upper-arm muscle connecting the shoulder and elbow that bends the arm and rotates the forearm.',
    summaryHi:
      'ऊपरी बांह की मुख्य मांसपेशी जो कंधे और कोहनी को जोड़ती है और हाथ मोड़ने में मदद करती है।',
    whatItDoesEn: [
      'Flexes the elbow joint so you can lift, carry, and pull objects smoothly.',
      'Works alongside the triceps and forearm muscles to stabilize upper-body strength.',
    ],
    whatItDoesHi: [
      'कोहनी को मोड़ने और सामान उठाने व खींचने में मुख्य भूमिका निभाती है।',
      'ट्राइसेप्स और कलाई की मांसपेशियों के साथ मिलकर बांह को संतुलित ताकत देती है।',
    ],
    wellnessTipsEn: [
      'Warm up shoulders and arms before sports or lifting weights to protect tendons.',
      'Eat protein-rich foods like dal, paneer, curd, sprouts, or eggs for healthy muscle recovery.',
    ],
    wellnessTipsHi: [
      'खेल या व्यायाम से पहले कंधे और बांह की हल्की स्ट्रेचिंग ज़रूर करें।',
      'मांसपेशियों की मजबूती के लिए दाल, पनीर, दही, स्प्राउट्स या प्रोटीन युक्त आहार लें।',
    ],
    aiPromptEn: 'What safe arm stretches and protein-rich foods support healthy muscle strength?',
    aiPromptHi: 'बाइसेप्स और मांसपेशियों की सेहत के लिए कौन से स्ट्रेच और प्रोटीन भोजन अच्छे हैं?',
  },
  liver: {
    id: 'liver',
    nameEn: 'Liver',
    nameHi: 'लिवर (यकृत)',
    labelEn: 'Liver',
    labelHi: 'लिवर',
    systemId: 'digestive',
    systemEn: 'Digestive & Metabolic',
    systemHi: 'पाचन और चयापचय',
    accentHex: '#f59e0b',
    cameraPreset: 'abdomen',
    calloutSide: 'left',
    summaryEn:
      'Filters nutrients from digested food, stores quick energy, and clears unwanted compounds.',
    summaryHi:
      'पचे हुए भोजन से पोषक तत्व छानता है, ऊर्जा संचित करता है और हानिकारक तत्व साफ करता है।',
    whatItDoesEn: [
      'Produces bile to help digest healthy fats smoothly.',
      'Balances blood sugar between meals by releasing stored glycogen.',
    ],
    whatItDoesHi: [
      'स्वस्थ वसा को पचाने के लिए पित्त (बाइल) बनाता है।',
      'भोजन के बीच ऊर्जा का संतुलन बनाए रखने में मदद करता है।',
    ],
    wellnessTipsEn: [
      'Drink clean water steadily and cut back on sugary sodas and packaged snacks.',
      'Include fibre-rich veggies, whole grains, and fresh seasonal fruits.',
    ],
    wellnessTipsHi: [
      'साफ़ पानी पर्याप्त मात्रा में पिएं और मीठे कोल्ड ड्रिंक व पैकेट स्नैक्स कम लें।',
      'हरी सब्ज़ियां, साबुत अनाज और मौसमी फल नियमित रूप से खाएं।',
    ],
    aiPromptEn: 'Which simple Indian home foods are gentle and supportive for liver and digestion?',
    aiPromptHi: 'लिवर और पाचन को स्वस्थ रखने वाले हल्के भारतीय घरेलू भोजन कौन से हैं?',
  },
  stomach: {
    id: 'stomach',
    nameEn: 'Stomach & Intestines',
    nameHi: 'पेट और आंतें',
    labelEn: 'Digestive',
    labelHi: 'पेट व आंतें',
    systemId: 'digestive',
    systemEn: 'Digestive System',
    systemHi: 'पाचन तंत्र',
    accentHex: '#fb923c',
    cameraPreset: 'abdomen',
    calloutSide: 'left',
    summaryEn:
      'Breaks down meals into absorbable energy, protein, vitamins, and minerals.',
    summaryHi:
      'खाए गए भोजन को छोटे कणों में तोड़कर शरीर के लिए ऊर्जा और पोषण तैयार करता है।',
    whatItDoesEn: [
      'Mixes food with natural digestive enzymes before passing it to the intestines.',
      'Beneficial gut bacteria thrive on fermented foods and natural plant fibre.',
    ],
    whatItDoesHi: [
      'प्राकृतिक पाचक एंजाइमों की मदद से भोजन को पचाकर आंतों तक भेजता है।',
      'दही, छाछ और फाइबर युक्त भोजन आंतों के अच्छे बैक्टीरिया को मजबूत रखते हैं।',
    ],
    wellnessTipsEn: [
      'Chew food slowly, eat at regular times, and include curd, buttermilk (chaas), or idli.',
      'Avoid skipping breakfast or lying flat immediately after a heavy dinner.',
    ],
    wellnessTipsHi: [
      'खाना धीरे और चबाकर खाएं तथा भोजन में दही, छाछ या भाप में बना खाना शामिल करें।',
      'नाश्ता न छोड़ें और भारी रात के खाने के तुरंत बाद न लेटें।',
    ],
    aiPromptEn: 'How can I improve digestion naturally and prevent bloating after meals?',
    aiPromptHi: 'पाचन को प्राकृतिक रूप से बेहतर रखने और पेट के भारीपन से बचने के उपाय क्या हैं?',
  },
  kidneys: {
    id: 'kidneys',
    nameEn: 'Left & Right Kidneys',
    nameHi: 'किडनी (गुर्दे)',
    labelEn: 'Kidneys',
    labelHi: 'किडनी',
    systemId: 'cardiovascular',
    systemEn: 'Renal & Fluid Balance',
    systemHi: 'द्रव संतुलन तंत्र',
    accentHex: '#38bdf8',
    cameraPreset: 'abdomen',
    calloutSide: 'right',
    summaryEn:
      'Twin bean-shaped filters along your mid-back that regulate water, electrolytes, and blood filtration.',
    summaryHi:
      'पीठ के निचले हिस्से में स्थित दो फ़िल्टर जो पानी, खनिज और रक्त की सफाई नियंत्रित करते हैं।',
    whatItDoesEn: [
      'Filter blood continuously to remove excess salts and metabolic waste.',
      'Keep hydration and electrolytes balanced through heat and exercise.',
    ],
    whatItDoesHi: [
      'रक्त से अतिरिक्त नमक और अपशिष्ट पदार्थों को लगातार छानकर बाहर निकालते हैं।',
      'गर्मी और व्यायाम के दौरान शरीर में पानी और खनिजों का संतुलन रखते हैं।',
    ],
    wellnessTipsEn: [
      'Sip 7–8 glasses of clean water throughout the day instead of waiting until very thirsty.',
      'Avoid excess packaged salty snacks and energy drinks.',
    ],
    wellnessTipsHi: [
      'प्यास बढ़ने का इंतज़ार किए बिना दिन भर में 7–8 गिलास साफ़ पानी घूंट-घूंट पिएं।',
      'अधिक नमक वाले पैकेट स्नैक्स और एनर्जी ड्रिंक से बचें।',
    ],
    aiPromptEn: 'How much water is ideal daily and what hydration habits help the kidneys?',
    aiPromptHi: 'किडनी को स्वस्थ रखने के लिए दिन भर में कितना पानी पीना चाहिए?',
  },
  lymphatic: {
    id: 'lymphatic',
    nameEn: 'Lymphatic Network',
    nameHi: 'लसीका नेटवर्क',
    labelEn: 'Lymphatic',
    labelHi: 'लसीका तंत्र',
    systemId: 'lymphatic',
    systemEn: 'Lymphatic System',
    systemHi: 'लसीका तंत्र',
    accentHex: '#a3e635',
    cameraPreset: 'chest',
    calloutSide: 'right',
    summaryEn:
      'A body-wide network of delicate vessels and lymph nodes that filters fluid and defends against germs.',
    summaryHi:
      'पूरे शरीर में फैला सूक्ष्म वाहिकाओं और लिम्फ नोड्स का जाल जो संक्रमण से रक्षा करता है।',
    whatItDoesEn: [
      'Returns excess tissue fluid smoothly back into your bloodstream.',
      'Houses immune cells inside lymph nodes to help fight infections early.',
    ],
    whatItDoesHi: [
      'ऊतकों के अतिरिक्त द्रव को साफ करके वापस रक्त प्रवाह में लौटाता है।',
      'लिम्फ नोड्स में मौजूद प्रतिरक्षा कोशिकाओं के ज़रिए संक्रमण से लड़ने में मदद करता है।',
    ],
    wellnessTipsEn: [
      'Daily movement, walking, and deep breathing naturally keep lymph fluid flowing smoothly.',
      'Stay well-hydrated and wash cuts cleanly so your immune nodes stay unburdened.',
    ],
    wellnessTipsHi: [
      'रोज़ टहलना, हल्का व्यायाम और गहरी सांस लेना लसीका प्रवाह को सक्रिय रखता है।',
      'पर्याप्त पानी पिएं और किसी भी खरोंच या चोट को तुरंत साफ़ रखें।',
    ],
    aiPromptEn: 'How does the lymphatic system protect immunity and how can movement support it?',
    aiPromptHi: 'लसीका तंत्र इम्युनिटी को कैसे मजबूत रखता है और व्यायाम इसमें कैसे मदद करता है?',
  },
  femur: {
    id: 'femur',
    nameEn: 'Femur (Thigh Bone)',
    nameHi: 'फीमर (जांघ की हड्डी)',
    labelEn: 'Femur',
    labelHi: 'फीमर हड्डी',
    systemId: 'skeletal',
    systemEn: 'Skeletal System',
    systemHi: 'कंकाल तंत्र',
    accentHex: '#e8dcc4',
    cameraPreset: 'legs',
    calloutSide: 'right',
    summaryEn:
      'The longest and strongest bone in the human body, supporting your upper-body weight when standing, walking, and running.',
    summaryHi:
      'मानव शरीर की सबसे लंबी और मजबूत हड्डी, जो खड़े होने, चलने और दौड़ने में पूरा सहारा देती है।',
    whatItDoesEn: [
      'Connects the hip socket to the knee joint to power smooth leg movement.',
      'Produces vital red and white blood cells inside its healthy bone marrow.',
    ],
    whatItDoesHi: [
      'कूल्हे के जोड़ को घुटने से जोड़कर पैरों की हर गति को शक्ति देती है।',
      'इसके अंदर की बोन मैरो शरीर के लिए आवश्यक रक्त कोशिकाएं बनाती है।',
    ],
    wellnessTipsEn: [
      'Get 15 minutes of gentle morning sunlight for Vitamin D and include curd, milk, ragi, or sesame.',
      'Wear supportive footwear during running or sports to cushion knee and thigh joints.',
    ],
    wellnessTipsHi: [
      'विटामिन D के लिए सुबह की हल्की धूप लें और आहार में दूध, दही, रागी या तिल शामिल करें।',
      'खेलते या दौड़ते समय आरामदायक जूते पहनें ताकि घुटनों और हड्डियों पर झटका न पड़े।',
    ],
    aiPromptEn: 'What daily foods and exercises help keep bones and joints strong?',
    aiPromptHi: 'हड्डियों और जोड़ों को मजबूत रखने के लिए कौन सा भोजन और व्यायाम फायदेमंद है?',
  },
  spine: {
    id: 'spine',
    nameEn: 'Spine & Posture',
    nameHi: 'रीढ़ की हड्डी और पॉश्चर',
    labelEn: 'Spine',
    labelHi: 'रीढ़ की हड्डी',
    systemId: 'skeletal',
    systemEn: 'Skeletal & Nervous Core',
    systemHi: 'अस्थि और तंत्रिका केंद्र',
    accentHex: '#60a5fa',
    cameraPreset: 'back',
    calloutSide: 'left',
    summaryEn:
      'A flexible column of vertebrae that supports upright posture and protects your spinal cord.',
    summaryHi:
      'कशेरुकाओं की लचीली श्रृंखला जो शरीर को सीधा सहारा देती है और स्पाइनल कॉर्ड की रक्षा करती है।',
    whatItDoesEn: [
      'Distributes upper-body weight smoothly through gentle natural curves.',
      'Protects the main nerve highway connecting your brain to your limbs.',
    ],
    whatItDoesHi: [
      'प्राकृतिक घुमाव के ज़रिए शरीर के ऊपरी हिस्से का भार संतुलित रखती है।',
      'मस्तिष्क से पूरे शरीर तक जाने वाली मुख्य नसों की रक्षा करती है।',
    ],
    wellnessTipsEn: [
      'Keep screens near eye level instead of bending your neck forward for long periods.',
      'Stand up every 45–60 minutes for gentle shoulder rolls and back stretches.',
    ],
    wellnessTipsHi: [
      'गर्दन को लंबे समय तक आगे झुकाने से बचें और स्क्रीन को आंखों की सीध में रखें।',
      'हर 45–60 मिनट में उठकर कंधे घुमाएं और पीठ की हल्की स्ट्रेचिंग करें।',
    ],
    aiPromptEn: 'What quick posture stretches help relieve neck and lower back stiffness?',
    aiPromptHi: 'गर्दन और कमर की जकड़न कम करने के लिए कौन सी आसान स्ट्रेचिंग मददगार है?',
  },
};

export const ORGAN_ORDER: OrganId[] = [
  'brain',
  'eyes',
  'heart',
  'lungs',
  'biceps',
  'liver',
  'stomach',
  'kidneys',
  'lymphatic',
  'femur',
  'spine',
];

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  {
    labelEn: string;
    labelHi: string;
    position: [number, number, number];
    target: [number, number, number];
  }
> = {
  full: {
    labelEn: 'Full Body',
    labelHi: 'पूरा शरीर',
    position: [0.08, 1.92, 4.45],
    target: [0, 1.8, 0],
  },
  head: {
    labelEn: 'Head',
    labelHi: 'सिर',
    position: [0.28, 3.24, 1.42],
    target: [0, 3.18, 0.02],
  },
  chest: {
    labelEn: 'Chest',
    labelHi: 'छाती',
    position: [0.24, 2.48, 1.72],
    target: [0, 2.42, 0.02],
  },
  abdomen: {
    labelEn: 'Abdomen',
    labelHi: 'पेट',
    position: [-0.22, 1.98, 1.75],
    target: [0, 1.96, 0.02],
  },
  legs: {
    labelEn: 'Lower Body',
    labelHi: 'पैर / फीमर',
    position: [0.25, 1.05, 2.1],
    target: [0, 0.96, 0.02],
  },
  back: {
    labelEn: 'Back',
    labelHi: 'पीठ',
    position: [0.22, 2.15, -3.2],
    target: [0, 2.0, -0.04],
  },
  left: {
    labelEn: 'Left',
    labelHi: 'बायां',
    position: [3.7, 1.92, 0.2],
    target: [0, 1.8, 0],
  },
  right: {
    labelEn: 'Right',
    labelHi: 'दायां',
    position: [-3.7, 1.92, 0.2],
    target: [0, 1.8, 0],
  },
  top: {
    labelEn: 'Top',
    labelHi: 'ऊपर',
    position: [0.05, 4.9, 1.35],
    target: [0, 2.1, 0],
  },
};
