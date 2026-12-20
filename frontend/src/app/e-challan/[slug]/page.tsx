import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SiteHeader } from '@/components/SiteHeader';
import { JsonLd, breadcrumbSchema, faqSchema, webPageSchema, serviceSchema, howToSchema } from '@/components/seo/JsonLd';
import { HeroForm } from '@/components/HeroForm';
import { RenewalBanner } from '@/app/motor-insurance/components/RenewalBanner';
import { CheckCircle2, MapPin, AlertCircle, ExternalLink, BookOpen } from 'lucide-react';
import { SITE_URL } from '@/lib/site-url';
import { STATES } from '@/data/e-challan-states';

// State-level metadata: capitals, cities, local enforcement content
const STATE_META: Record<string, { capital: string; majorCities: string[]; localContent: string }> = {
  'delhi': {
    capital: 'New Delhi',
    majorCities: ['Central Delhi', 'Dwarka', 'Rohini', 'Saket', 'Laxmi Nagar'],
    localContent: 'Delhi operates one of India\'s most advanced Integrated Traffic Management Systems (ITMS) with 3,000+ CCTV cameras across major intersections. High-challan zones include Ring Road, NH-48 (Delhi-Gurgaon Expressway), Connaught Place, and Outer Ring Road. Delhi Traffic Police conducts special night enforcement drives on weekends near entertainment areas, resulting in high drink-drive challan volumes. All Delhi challans are adjudicated at district courts in Tis Hazari, Saket, Dwarka, or Patiala House. Lok Adalat sessions are held at each district court, typically every Monday. Vehicles with 3+ pending challans risk RC suspension at renewal.',
  },
  'maharashtra': {
    capital: 'Mumbai',
    majorCities: ['Mumbai', 'Pune', 'Nagpur', 'Thane', 'Nashik'],
    localContent: 'Maharashtra issues challans through the Maha Traffic app and CCTV-based enforcement across Mumbai, Pune, and Nagpur. High-enforcement corridors include the Mumbai-Pune Expressway (NH-48), Western Express Highway, and Eastern Express Highway. Mumbai Traffic Police runs frequent helmet and seat belt drives in Andheri, Borivali, and Thane. Pune\'s Hinjawadi IT corridor sees high speeding violations. Nagpur has strict enforcement near Ambazari and Wardha Road. Maharashtra Lok Adalat settlements are handled through district courts in Mumbai (Esplanade Court), Pune (Shivajinagar Court), and Nagpur. First-time offenders can often settle eligible challans legally and hassle-free through Lok Adalat.',
  },
  'uttar-pradesh': {
    capital: 'Lucknow',
    majorCities: ['Lucknow', 'Noida', 'Agra', 'Kanpur', 'Varanasi'],
    localContent: 'In Uttar Pradesh, traffic e-challans are issued by the Uttar Pradesh Traffic Police, a wing of the state police, across major cities and districts including Lucknow, Noida, Ghaziabad, Kanpur, Agra, Varanasi, Prayagraj and Meerut. Enforcement relies heavily on AI driven Automatic Number Plate Recognition (ANPR) cameras, with Lucknow alone deploying more than 600 ANPR and AI cameras across roads such as Faizabad Road, Kanpur Road and Sitapur Road, along with heavy coverage around Hazratganj and Gomti Nagar. High speed corridors are closely watched, among them the Yamuna Expressway, the Lucknow to Agra Expressway, the Noida to Greater Noida Expressway and NH-9, where cameras capture overspeeding, red light jumping and helmet violations. Challans are adjudicated at the District and Sessions Courts in each district, such as the court complex at Surajpur in Gautam Buddh Nagar that serves Noida. The Uttar Pradesh State Legal Services Authority (UPSLSA) organises Lok Adalat sittings, where eligible compoundable traffic challans can be settled at district court complexes without court fees. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'karnataka': {
    capital: 'Bengaluru',
    majorCities: ['Bengaluru', 'Mysuru', 'Hubballi', 'Mangaluru'],
    localContent: 'Karnataka State Police issues e-challans through KSP portal across Bengaluru, Mysuru, and other cities. Bengaluru\'s Outer Ring Road (ORR), Hosur Road (NH-44), and Bannerghatta Road are top challan zones. Traffic enforcement is high in Whitefield, Electronic City, and Koramangala IT corridors during peak hours. Mysuru Road and Tumkur Road see frequent speeding challans. Bengaluru traffic cases are adjudicated at City Civil Court (Mayo Hall) and Magistrate courts in each zone. Karnataka Lok Adalat is operated by Karnataka State Legal Services Authority (KSLSA) with sessions every month.',
  },
  'tamil-nadu': {
    capital: 'Chennai',
    majorCities: ['Chennai', 'Coimbatore', 'Madurai', 'Salem', 'Tirupur'],
    localContent: 'Traffic e-challans in Tamil Nadu are issued by the Tamil Nadu Traffic Police under the Tamil Nadu Police, with the Greater Chennai Traffic Police under the Chennai Police Commissionerate handling enforcement across the capital. Major enforcement hubs include Chennai, Coimbatore, Madurai, Tiruchirappalli and Salem. The authorities rely heavily on automatic number plate recognition (ANPR) and CCTV networks, and in 2025 the Greater Chennai Traffic Police added 170 new ANPR cameras to curb wrong-side driving and began trials of AI powered ANPR bike interceptors that send e-challans directly to registered mobile numbers. A smart surveillance expansion with CCTV and ANPR cameras at dozens of locations across north Chennai was announced in November 2025. Highway enforcement with speed cameras covers corridors such as NH-48 between Chennai and Bengaluru and NH-32, the old GST Road toward Tiruchirappalli. Contested challans are adjudicated before the Chennai Metropolitan Magistrate Courts and the District and Sessions Courts in each district. The Tamil Nadu State Legal Services Authority (TNSLSA) organises Lok Adalat sittings where traffic challans can be settled amicably, and the National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). To stay compliant, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'telangana': {
    capital: 'Hyderabad',
    majorCities: ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar'],
    localContent: 'In Telangana, traffic e-challans are issued by the traffic wings of the Hyderabad, Cyberabad and Rachakonda police commissionerates, which together cover Hyderabad, Secunderabad, the HITEC City corridor and the surrounding districts, with the Telangana State Police managing enforcement elsewhere in the state. The system is heavily technology driven, using an Intelligent Traffic Management System supported by Automatic Number Plate Recognition (ANPR) cameras, CCTV networks, laser speed guns and handheld e-challan devices. Reports indicate more than 300 ANPR cameras in service with further installations approved to automatically detect helmet and seatbelt non compliance, overspeeding, red light jumping and triple riding; enforcement authorities issued over 1.17 crore challans in Hyderabad during 2025. Traffic cases are adjudicated at the Metropolitan Magistrate and District and Sessions Courts, including the criminal courts at Nampally in Hyderabad. The Telangana State Legal Services Authority (TSLSA) organises Lok Adalat sittings where eligible compoundable traffic challans can be settled at district court complexes. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'kerala': {
    capital: 'Thiruvananthapuram',
    majorCities: ['Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur'],
    localContent: 'Kerala Motor Vehicles Department and state police issue e-challans through M-Parivahan app and fixed cameras. High-enforcement zones include NH-66 (Mumbai-Kanyakumari Highway), Kochi bypass, and Thiruvananthapuram-Kollam NH. Kochi Metropolitan area sees the highest challan volume, particularly in Kakkanad IT corridor and Marine Drive. Kerala has strict drunk driving enforcement with regular check-posts on major highways, especially during festivals like Onam and Vishu. Challans are adjudicated at District Magistrate courts. Kerala has permanent Lok Adalat benches at all district courts managed by KELSA (Kerala Legal Services Authority).',
  },
  'haryana': {
    capital: 'Chandigarh',
    majorCities: ['Gurgaon', 'Faridabad', 'Ambala', 'Panipat', 'Karnal'],
    localContent: 'Haryana traffic police enforces challans through ITMS cameras on national highways and state roads. Top enforcement corridors include NH-44 (Delhi-Ambala), NH-48 (Delhi-Gurgaon-Jaipur), and NH-58 (Delhi-Meerut bypass via Gurgaon). Gurgaon\'s Golf Course Road, MG Road, and Sohna Road are major challan zones. Faridabad enforcement is active on Mathura Road and Delhi-Faridabad Flyway. Karnal and Ambala see high commercial vehicle challan volumes. Haryana Lok Adalat sessions held at Gurugram, Faridabad, Ambala, and Karnal district courts under HALSA (Haryana State Legal Services Authority).',
  },
  'punjab': {
    capital: 'Chandigarh',
    majorCities: ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala'],
    localContent: 'In Punjab, traffic e-challans are issued by the Punjab Traffic Police, a wing of the state police, with the modern online challan system rolled out from January 2026 across the main cities of Ludhiana, Jalandhar, Amritsar and Mohali and expanding further statewide. Enforcement uses high definition Pan Tilt Zoom cameras, Automatic Number Plate Recognition (ANPR) systems and bullet cameras mounted at busy junctions to record violations such as signal jumping, stop line crossing and riding without a helmet; Amritsar alone has around 1,189 CCTV cameras supporting the initiative. Challans are delivered to the registered address of the vehicle owner, and unpaid challans can lead to the vehicle registration certificate being locked for services like transfer or renewal. Traffic cases are adjudicated at the District and Sessions Courts in each district. The Punjab State Legal Services Authority (PSLSA) organises Lok Adalat sittings, where eligible compoundable traffic challans can be settled at district court complexes through the District Legal Services Authority, often at a reduced amount. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'rajasthan': {
    capital: 'Jaipur',
    majorCities: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer'],
    localContent: 'The Rajasthan State Police runs a digital e-challan system that has replaced paper challans across the state. Jodhpur was the first city in Rajasthan to adopt e-challans back in 2011, and today the Jaipur Traffic Police issue challans both manually, via officers\' handheld devices, and automatically through CCTV cameras at key junctions. Enforcement is heaviest on NH-48 (Delhi-Jaipur-Mumbai), NH-58 (Jaipur-Agra) and NH-112, and on Jaipur corridors such as Ajmer Road, Tonk Road and JLN Marg. Rajasthan also sees high tourist-vehicle challan volumes around Jodhpur, Udaipur and Jaisalmer during the October-March peak season, while commercial-vehicle overloading challans are common on the Kota-Bundi mining routes. All Rajasthan challans are adjudicated at district courts, with Jaipur cases heard at the Jaipur District & Sessions Court. Lok Adalat under the Rajasthan State Legal Services Authority (RSLSA) operates at all 33 district courts, and eligible traffic challans can be settled there with savings of up to 50% and no court visit (the 2026 National Lok Adalat dates were 14 March, 9 May, 12 September and 12 December). You can check and pay Rajasthan e-challans on echallan.parivahan.gov.in or the Rajasthan traffic police portal, or let ChallanSetu check your eligibility and handle a legal Lok Adalat settlement for you.',
  },
  'gujarat': {
    capital: 'Gandhinagar',
    majorCities: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar'],
    localContent: 'Gujarat Traffic Police uses intelligent traffic management across Ahmedabad, Surat, and Vadodara. Key enforcement zones include Ahmedabad-Vadodara Expressway (NH-48), SP Ring Road (Ahmedabad), and Surat\'s Ring Road. Ahmedabad\'s BRTS corridor has strict enforcement for vehicles entering bus lanes. Surat sees high two-wheeler challan volume near textile market areas. Gujarat being a dry state has zero alcohol tolerance — drink-drive cases are treated with maximum severity. All challans go through district courts: Ahmedabad cases at Gujarat High Court jurisdiction, Surat at Surat District Court. Lok Adalat under GSLSA operates monthly.',
  },
  'madhya-pradesh': {
    capital: 'Bhopal',
    majorCities: ['Bhopal', 'Indore', 'Gwalior', 'Jabalpur', 'Rewa'],
    localContent: 'Madhya Pradesh Police enforces e-challans via CCTV across Bhopal, Indore, and Gwalior. Major enforcement corridors include NH-46 (Bhopal-Indore), NH-3 (Agra-Bombay Highway), and NH-86. Indore\'s AB Road and Ring Road are top challan zones — Indore ranks among India\'s top 10 cities for traffic challan volume. Bhopal enforcement is active near New Market, Hoshangabad Road, and Arera Colony. Gwalior sees high enforcement near Gwalior Fort approach. MP Lok Adalat sessions are conducted by MPSLSA at all divisional headquarters monthly.',
  },
  'west-bengal': {
    capital: 'Kolkata',
    majorCities: ['Kolkata', 'Asansol', 'Siliguri', 'Durgapur', 'Howrah'],
    localContent: 'West Bengal Traffic Police issues e-challans through CCTV and manual enforcement across Kolkata, Howrah, and Siliguri. Key challan zones include AJC Bose Road, EM Bypass, VIP Road (Kolkata), and NH-12 (Kolkata-Siliguri). Kolkata sees high traffic violations near business districts — Park Street, Salt Lake, and Rajarhat IT corridor. Howrah Bridge approach roads have strict enforcement. Siliguri on Sevoke Road sees high commercial vehicle challan volume. Kolkata traffic cases go through Calcutta High Court jurisdiction courts. West Bengal Lok Adalat is managed by WBSLSA with sessions at Calcutta High Court and all district courts.',
  },
  'bihar': {
    capital: 'Patna',
    majorCities: ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur'],
    localContent: 'Bihar Traffic Police enforces e-challans particularly in Patna, Gaya, and Muzaffarpur. High-enforcement zones include NH-19 (Patna-Varanasi), NH-28 (Muzaffarpur-Gorakhpur), and Bailey Road (Patna). Patna sees highest challan volume during peak festival periods — Chhath Puja and Durga Puja create massive traffic violations. Commercial vehicle overloading is a major violation on Gaya-Bodh Gaya pilgrim routes. Bihar traffic cases are handled at Patna District and Sessions Court and respective city magistrate courts. Bihar Legal Services Authority (BSLSA) operates Lok Adalat at district level.',
  },
  'andhra-pradesh': {
    capital: 'Amaravati',
    majorCities: ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati'],
    localContent: 'Andhra Pradesh Traffic Police uses CCTV enforcement across Visakhapatnam, Vijayawada, and Tirupati. Key challan zones include NH-16 (Chennai-Kolkata), NH-65 (Hyderabad-Pune), and Beach Road (Visakhapatnam). Visakhapatnam sees high challan volume near IT sector (Rushikonda) and Steel Plant area. Tirupati enforces strict traffic rules near temple precincts — violations have zero tolerance. Vijayawada\'s Bandar Road and Eluru Road are major enforcement corridors. AP traffic cases are handled at respective district courts. Lok Adalat is operated by APSLSA with sessions on the second Saturday of every month.',
  },
  'odisha': {
    capital: 'Bhubaneswar',
    majorCities: ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Berhampur'],
    localContent: 'In Odisha, traffic e-challans are issued by the Odisha Traffic Police along with the enforcement staff of the State Transport Department, covering cities and districts such as Bhubaneswar, Cuttack, Puri, Khordha, Rourkela and the Paradip corridor. Enforcement is expanding through CCTV and Automatic Number Plate Recognition (ANPR) cameras, and automatic challans are also generated through the Intelligent Enforcement Management System used by the Transport Department, flagging violations like overspeeding, red light jumping and riding without a helmet along city roads and coastal highways. In a recent drive the Transport Department and the State Police issued 4,476 e-challans within three days, and the department has set e-challan collection targets, including a figure of about Rs 1.21 crore for the Bhubaneswar RTO-1, RTO-2 and Khordha offices for the 2025-26 financial year. Challans are adjudicated at the District and Sessions Courts in each district. The Odisha State Legal Services Authority (OSLSA) organises Lok Adalat sittings where eligible compoundable traffic challans can be settled at district court complexes. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'assam': {
    capital: 'Dispur',
    majorCities: ['Guwahati', 'Dibrugarh', 'Silchar', 'Jorhat'],
    localContent: 'Traffic e-challans in Assam are issued by the Assam Police and the Guwahati Traffic Police, with Guwahati serving as the main enforcement hub and other activity concentrated in Dibrugarh, Sonitpur, Silchar and Jorhat. The capital relies on an Integrated Traffic Management System (ITMS) with cameras at major junctions along GS Road, backed by ANPR cameras that capture number plates and record violations such as red light jumping, riding without a helmet, wrong-side driving and overspeeding. The state transport department has also deployed ANPR cameras and speed radar guns along major corridors including the Guwahati bypass and stretches of National Highway 27. E-challans in Assam are generally payable within 60 days of issue. Contested challans are adjudicated before the District and Sessions Court, Kamrup Metropolitan in Guwahati and the district courts elsewhere in the state. The Assam State Legal Services Authority (ASLSA), headquartered next to the Gauhati High Court in Guwahati, organises Lok Adalat sittings through the District Legal Services Authorities where traffic challans can be settled amicably, and the National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). To stay compliant, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'jharkhand': {
    capital: 'Ranchi',
    majorCities: ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro'],
    localContent: 'Jharkhand Police issues e-challans across Ranchi, Jamshedpur, Dhanbad and Bokaro through a mix of CCTV, signal cameras and officers\' handheld devices. In August 2026 Ranchi traffic police installed new speed-violation-detection (SVD) cameras on several major roads and accident-prone spots, and the Ranchi Smart City C4 command centre (around Rs 146 crore) now links ANPR, traffic monitoring and the e-challan system. Jamshedpur is rolling out automatic ANPR-based e-challan generation at Bistupur and Sakchi, which auto-generates challans and sends fine details by SMS. Major enforcement corridors include NH-33 (Ranchi-Jamshedpur), NH-23 (Ranchi-Patna) and NH-2, with heavy commercial-vehicle and overloading enforcement on Dhanbad\'s coal-mining routes and Bokaro\'s steel-city roads. Traffic cases fall under Jharkhand High Court jurisdiction, with Ranchi cases at Ranchi District Court and Jamshedpur at the East Singhbhum District Court. Traffic challans make up a large share of Lok Adalat cases in Jharkhand: the Jharkhand State Legal Services Authority (JHALSA) and district DLSAs hold National Lok Adalats (the 2026 dates were 14 March, 9 May, 12 September and 12 December), with pre-Lok Adalat sittings in the districts beforehand. You can check and pay Jharkhand e-challans on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'chhattisgarh': {
    capital: 'Raipur',
    majorCities: ['Raipur', 'Bilaspur', 'Durg', 'Korba'],
    localContent: 'Chhattisgarh Police enforces traffic challans in Raipur, Bilaspur, and Durg through camera systems. Key challan zones include NH-53 (Raipur-Nagpur), NH-30 (Raipur-Bhopal), and NH-130. Raipur\'s VIP Road, Telibandha, and Shankar Nagar areas see highest signal-jumping violations. Korba industrial area has high commercial vehicle challan volume due to coal transportation routes. Bilaspur sees active enforcement near High Court complex. Traffic cases handled at Chhattisgarh High Court jurisdiction — Raipur District Court for metro cases. CGSLSA manages monthly Lok Adalat sessions.',
  },
  'uttarakhand': {
    capital: 'Dehradun',
    majorCities: ['Dehradun', 'Haridwar', 'Rishikesh', 'Haldwani'],
    localContent: 'Traffic e-challans in Uttarakhand are issued by the Uttarakhand Traffic Police under the Uttarakhand Police, covering Dehradun, Haridwar, Haldwani, Roorkee and Rishikesh. Enforcement combines handheld devices used by officers with automated CCTV and ANPR cameras, and Dehradun alone has more than 100 cameras linked to the e-challan system. In 2025 the authorities strengthened monitoring with a mobile task force and additional ANPR installations, and the Delhi to Dehradun Expressway now uses ANPR cameras tied to automated overspeeding notices. Key highway enforcement zones include NH-58 toward Badrinath, NH-72 around Haridwar and NH-73 between Dehradun and Rishikesh. Reports indicate the state issued more than eight lakh transport challans in the 2025-26 financial year, with cameras doing most of the detection and Dehradun seeing a sharp year on year rise in cases. Contested challans are adjudicated before the District and Sessions Court in Dehradun and the courts in each district. The Uttarakhand State Legal Services Authority (UKSLSA) runs Lok Adalat sittings, including monthly district sittings, where traffic challans can be settled amicably, and the National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). To stay compliant, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'himachal-pradesh': {
    capital: 'Shimla',
    majorCities: ['Shimla', 'Dharamshala', 'Manali', 'Solan'],
    localContent: 'Himachal Pradesh Police enforces strict traffic rules particularly on mountain roads and tourist zones. Key enforcement areas include NH-3 (Delhi-Shimla-Mandi), NH-21 (Chandigarh-Manali), and NH-154 (Pathankot-Mandi). Manali and Rohtang Pass approaches have strict overloading and unfit vehicle enforcement. Shimla\'s Cart Road and Mall Road are active signal-jumping enforcement zones. Tourist vehicle overloading is a major violation issue in summer season. Traffic cases handled at Himachal Pradesh High Court (Shimla) jurisdiction. HP Legal Services Authority (HPSLSA) manages monthly Lok Adalat.',
  },
  'goa': {
    capital: 'Panaji',
    majorCities: ['Panaji', 'Margao', 'Vasco', 'Mapusa'],
    localContent: 'Goa Police enforces strict traffic rules particularly against drunk driving — Goa has one of India\'s highest drink-drive challan rates due to tourism. Key enforcement zones include NH-66 (Mumbai-Mangaluru), Panaji-Porvorim-Mapusa stretch, and beach resort areas in North and South Goa. Breathalyzer tests are standard practice on weekends and holidays. Helmet enforcement is strict across Panaji, Margao, and Vasco. Traffic cases handled at Goa District Court (Panaji). Lok Adalat sessions operated by Goa Legal Services Authority (GSLSA) on the second Saturday of every month.',
  },
  'jammu-kashmir': {
    capital: 'Srinagar/Jammu',
    majorCities: ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla'],
    localContent: 'Traffic e-challans in the Union Territory of Jammu and Kashmir are issued by the Jammu and Kashmir Traffic Police, with Srinagar and Jammu as the two principal enforcement cities. The Union Territory has moved to a fully digital, 100 per cent e-challaning system integrated with an instant payment gateway, and in 2025 the traffic police issued close to 15 lakh digital fines. Enforcement uses electronic devices approved under Rule 167A of the Central Motor Vehicles Rules, including CCTV, speed cameras, ANPR systems and body cameras, and Srinagar operates an ANPR based system to monitor parking across key commercial areas. In a notable 2025 ruling, a Srinagar traffic court quashed challans issued through personal mobile phones, reinforcing that only certified, integrated devices may be used. Contested challans are adjudicated before the traffic courts and the District and Sessions Courts in Srinagar and Jammu. The Jammu and Kashmir Legal Services Authority (JKLSA), through the District Legal Services Authorities in Srinagar and Jammu, holds Special Lok Adalat sittings where large numbers of traffic challans are settled amicably, and the National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). To stay compliant, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'ladakh': {
    capital: 'Leh',
    majorCities: ['Leh', 'Kargil'],
    localContent: 'Ladakh Police enforces traffic rules on one of the world\'s most challenging road networks. Key enforcement zones include Leh-Manali Highway (NH-3), Leh-Srinagar Highway (NH-1), and Leh city approaches. Overloading of tourist vehicles is the most common violation — strictly enforced near Khardung La and Chang La. Speed limits are strictly enforced on mountain passes. Helmet rules apply strictly across Leh and Kargil. Unfit vehicle certifications are carefully checked for tourist taxis. Traffic cases handled at UT of Ladakh Court at Leh. Lok Adalat sessions conducted by Ladakh Legal Services Authority (LLSA).',
  },
  'manipur': {
    capital: 'Imphal',
    majorCities: ['Imphal', 'Bishnupur', 'Churachandpur'],
    localContent: 'Manipur Traffic Police enforces e-challans in Imphal and surrounding districts. Key enforcement zones include NH-2 (Imphal-Jiribam), NH-37 (Imphal-Moreh), and Imphal city centre. Imphal\'s Paona Bazaar, Thangal Bazaar, and Nagamapal areas see highest signal-jumping violations. Overloading on Imphal-Jiribam highway is a major commercial vehicle issue. Helmet enforcement is active across Imphal East and West districts. Traffic cases handled at Manipur High Court jurisdiction (Imphal). Lok Adalat by MSLSA held monthly at district courts.',
  },
  'meghalaya': {
    capital: 'Shillong',
    majorCities: ['Shillong', 'Tura', 'Nongstoin'],
    localContent: 'Meghalaya Police enforces traffic challans in Shillong and East Khasi Hills district. Key enforcement areas include NH-6 (Shillong-Guwahati), NH-40 (Shillong-Dawki), and Shillong city centre near Police Bazaar. Shillong sees high tourist vehicle violations particularly during Northeast tourism season. Overloading on mining routes toward Jowai and Nongstoin is common. Tura in West Garo Hills has active enforcement on NH-51. Traffic cases handled at Meghalaya High Court (Shillong). MHLSA manages monthly Lok Adalat sessions.',
  },
  'nagaland': {
    capital: 'Kohima',
    majorCities: ['Kohima', 'Dimapur', 'Mokokchung'],
    localContent: 'Nagaland Police enforces traffic rules in Kohima, Dimapur, and other districts. Key enforcement zones include NH-2 (Dimapur-Kohima), NH-29 (Kohima-Imphal), and Dimapur commercial areas near Hongkong Market. Dimapur, being a commercial hub, sees highest challan volume for signal violations and parking. Kohima enforcement is strict near state secretariat and court complex. Commercial vehicle overloading is common on Dimapur-Kohima supply routes. Traffic cases handled at Nagaland High Court (Kohima). NSLSA manages Lok Adalat sessions monthly.',
  },
  'tripura': {
    capital: 'Agartala',
    majorCities: ['Agartala', 'Dharmanagar', 'Udaipur'],
    localContent: 'Tripura Police enforces traffic challans in Agartala and other major towns. Key enforcement areas include NH-8 (Agartala-Sabroom), NH-44 (Agartala-Dharmanagar), and Agartala city areas near Battala and Khayerpur. Agartala sees highest challan volume due to high two-wheeler density and limited road width. Border trade vehicles on Bangladesh corridor routes face frequent overloading checks. Traffic cases handled at Tripura High Court (Agartala) jurisdiction. TSLSA operates Lok Adalat on the second Saturday of each month.',
  },
  'mizoram': {
    capital: 'Aizawl',
    majorCities: ['Aizawl', 'Lunglei', 'Champhai'],
    localContent: 'Mizoram Traffic Police enforces challans in Aizawl and district headquarters. Key enforcement zones include NH-306 (Aizawl-Champhai), NH-302 (Aizawl-Lunglei), and Aizawl city roads near Bara Bazaar. Aizawl\'s hilly terrain makes speeding violations particularly dangerous — strict speed limits enforced. Overloading is common on Champhai trade route with Myanmar. Helmet violations are actively enforced across urban areas. Traffic cases handled at Gauhati High Court (Aizawl Bench). MZSLSA manages Lok Adalat sessions monthly.',
  },
  'sikkim': {
    capital: 'Gangtok',
    majorCities: ['Gangtok', 'Namchi', 'Geyzing'],
    localContent: 'Sikkim Traffic Police enforces strict rules on mountain roads, particularly for tourist vehicles. Key enforcement zones include NH-10 (Siliguri-Gangtok), NH-310 (Gangtok-Nathu La), and Gangtok city centre near MG Marg. Overloading and speeding on mountain passes (Nathu La 4,310m, Jelep La) are zero-tolerance violations. Tourist taxi overloading is strictly checked at entry points. Gangtok\'s MG Marg is a pedestrian zone — vehicle violations carry heavy fines. Traffic cases handled at Sikkim High Court (Gangtok). SLSA Sikkim manages Lok Adalat sessions.',
  },
  'arunachal-pradesh': {
    capital: 'Itanagar',
    majorCities: ['Itanagar', 'Naharlagun', 'Pasighat'],
    localContent: 'Arunachal Pradesh Police enforces traffic rules across its mountainous terrain and border areas. Key enforcement zones include NH-415 (Itanagar-Bhalukpong), NH-229 (Itanagar-Passighat), and Itanagar city areas near Naharlagun. Inner Line Permit (ILP) verification creates additional checkpoints where vehicle documents are scrutinized. Overloading on supply routes to remote districts is common. Itanagar and Naharlagun see highest challan volume for two-wheeler violations. Traffic cases handled at Gauhati High Court jurisdiction (Permanent Bench at Itanagar). ASLSA manages Lok Adalat.',
  },
  'andaman-nicobar': {
    capital: 'Port Blair',
    majorCities: ['Port Blair', 'Car Nicobar'],
    localContent: 'Andaman & Nicobar Islands Police enforces traffic rules across Port Blair and South Andaman. Key enforcement zones include NH-223 (Port Blair-Diglipur), Andaman Trunk Road, and Port Blair city areas near Aberdeen Bazaar and Haddo Wharf. Port Blair has strict vehicle density controls — only island-registered vehicles allowed, limiting total vehicle count. Speeding enforcement is active near Marine Hill and Corbyn\'s Cove beach road. Two-wheeler helmet violations are most common challan type. Traffic cases handled at Port Blair District & Sessions Court. Lok Adalat conducted by A&N SLSA.',
  },
  'lakshadweep': {
    capital: 'Kavaratti',
    majorCities: ['Kavaratti', 'Agatti', 'Minicoy'],
    localContent: 'Lakshadweep Administration enforces traffic rules across island territories. Kavaratti (capital island) has the highest vehicle density. Key enforcement areas include Kavaratti island internal roads and Agatti airport approach road. Vehicle population is strictly controlled across all islands. Speed limits are low — 40 kmph maximum on all island roads. Two-wheeler helmet rules are strictly enforced. Import of vehicles to Lakshadweep requires special permission. Traffic cases handled at UT Lakshadweep Court (Kavaratti). Lok Adalat conducted by Lakshadweep SLSA.',
  },
  'daman-diu': {
    capital: 'Daman',
    majorCities: ['Daman', 'Diu', 'Silvassa'],
    localContent: 'Daman & Diu Traffic Police enforces rules in Daman and Diu union territory. Key enforcement zones include NH-48 (passing through Daman), Daman city roads near market areas, and Diu island roads. Diu being a tourist destination sees high weekend traffic violations — parking and speeding are common issues. Daman\'s proximity to Gujarat creates high cross-state commercial vehicle movement with frequent overloading checks. Helmet and seat belt enforcement is active. Traffic cases handled at Daman & Diu District Court. Lok Adalat by D&D SLSA conducted monthly.',
  },
  'dadra-nagar-haveli': {
    capital: 'Silvassa',
    majorCities: ['Silvassa', 'Naroli', 'Samarvarni'],
    localContent: 'Dadra & Nagar Haveli Traffic Police enforces rules in Silvassa and the union territory. Key enforcement zones include NH-48 (passing through DNH), Silvassa industrial estate approach roads, and Vapi-Silvassa connector. DNH\'s industrial character means high commercial vehicle traffic — overloading on factory supply routes is a major violation. Silvassa city has active signal and helmet enforcement near Swaminarayan Temple tourist zone. Gujarat border creates high cross-state commercial vehicle movement. Traffic cases handled at DNH District Court (Silvassa). Lok Adalat by DNH SLSA conducted monthly.',
  },
};

// Metadata for these 35 state pages is consumed twice — once by
// generateMetadata() and once by the page's WebPage JSON-LD. Build both from
// one place so the two can never disagree about title, description or date.
//
// Titles stay under ~60 chars *including* the "| ChallanSetu" the root layout
// appends, so Google renders them whole instead of truncating mid-phrase.
const STATE_PAGE_MODIFIED_ISO = '2026-12-16'; // keep in sync with STATE_DATE in sitemap.ts

function stateSeo(slug: string, state: { name: string; rtoCode: string }) {
  const meta = STATE_META[slug];
  const cities = meta?.majorCities?.slice(0, 3) ?? [];
  const cityList = cities.join(', ');
  // Only weave the city list into the description when we actually have cities —
  // otherwise it produced redundant copy like "…free — Uttar Pradesh.".
  const description = cities.length
    ? `Check pending e-challans in ${state.name} (${state.rtoCode}) free — covering ${cityList}. Settle legally and hassle-free via Lok Adalat and lawyer support, no court visit required.`
    : `Check pending e-challans and traffic fines in ${state.name} (${state.rtoCode}) for free. Settle legally and hassle-free via Lok Adalat and lawyer support — no court visit required.`;
  return {
    meta,
    // Fall back to the state name only where the body still needs a label.
    cityList: cityList || state.name,
    // rtoCode makes each title genuinely distinct (not just the state name).
    title: `${state.name} E-Challan Check (${state.rtoCode}) & Settlement`,
    description,
  };
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const state = STATES[slug];
  if (!state) return {};
  const { title, description } = stateSeo(slug, state);
  const image = `${SITE_URL}/images/states/e_challan_${slug.replace(/-/g, '_')}.webp`;
  const canonicalUrl = `${SITE_URL}/e-challan/${slug}`;
  return {
    title,
    description,
    keywords: [
      `e-challan ${state.name}`,
      `e challan ${state.name}`,
      `${state.name} e challan check`,
      `traffic challan ${state.name}`,
      `${state.rtoCode} challan check`,
      `check challan ${state.name} online`,
      `pending challan ${state.name}`,
      `${state.name} traffic fine`,
      `echallan ${state.rtoCode}`,
      `${state.name} vehicle challan`,
      `Lok Adalat challan ${state.name}`,
      `traffic challan settlement ${state.name}`,
      `how to pay e challan ${state.name}`,
      `${state.name} challan check online`,
      `unpaid challan ${state.name}`,
      `${state.name} challan settlement`,
    ],
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: canonicalUrl,
      siteName: 'ChallanSetu',
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: `Check and settle e-challan in ${state.name} | ${state.authority}` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
}

export function generateStaticParams() {
  return Object.keys(STATES).map((slug) => ({ slug }));
}

export default async function StatePage({ params }: Props) {
  const { slug } = await params;
  const state = STATES[slug];
  if (!state) notFound();

  // Real per-state data woven into the FAQs so each state page differs materially
  // (not boilerplate with just the name swapped) — key for avoiding duplicate content.
  const sm = STATE_META[slug] ?? { capital: '', majorCities: [] as string[], localContent: '' };
  const topCities = sm.majorCities.slice(0, 3).join(', ');

  const faqs = [
    {
      q: `How do I check my e-challan in ${state.name}?`,
      a: `Enter your ${state.rtoCode}-registered vehicle number on ChallanSetu. We instantly fetch all pending challans linked to your vehicle${topCities ? ` across ${topCities} and other ${state.name} cities` : ''}, and show you the offence details, fine amounts, and available options.`,
    },
    {
      q: `Which areas in ${state.name} issue the most challans?`,
      a: `Camera-based and on-road enforcement in ${state.name} is heaviest in ${topCities || state.name}${sm.capital ? `, with ${sm.capital} seeing the highest volume` : ''}. Most challans are issued by the ${state.authority} for signal jumping, overspeeding, no helmet and no seatbelt. Enter your vehicle number on ChallanSetu to see exactly what is pending against your vehicle.`,
    },
    {
      q: `Can I settle my ${state.name} traffic challan legally?`,
      a: `Yes. Through the Lok Adalat process, eligible challans in ${state.name} can be settled legally and hassle-free. ChallanSetu checks your eligibility and handles the entire process with expert lawyer support.`,
    },
    {
      q: `How to pay e-challan online in ${state.name}?`,
      a: `You can pay ${state.name} e-challans online via the official ${state.authority} portal or through Parivahan (echallan.parivahan.gov.in). However, before paying, check if you're eligible for Lok Adalat settlement — a legal, hassle-free way to resolve your challan with no court visit required.`,
    },
    {
      q: `What is the fine for not wearing a helmet in ${state.name}?`,
      a: `The fine for not wearing a helmet in ${state.name} is ₹1,000 for the first offence, and ₹2,000 with possible disqualification for repeat offences, as per the Motor Vehicles (Amendment) Act, 2019.`,
    },
    {
      q: `What is the penalty for jumping a red signal in ${state.name}?`,
      a: `Jumping a red signal in ${state.name} attracts a fine of ₹1,000–₹5,000 depending on the number of previous violations. Repeat offenders may also face licence suspension.`,
    },
    {
      q: `Can I check ${state.name} challan by driving licence number?`,
      a: `Yes. You can check pending challans in ${state.name} by either your vehicle registration number (${state.rtoCode}XXAABBBB format) or your driving licence number. Enter either on ChallanSetu to see all linked challans.`,
    },
    {
      q: `What happens if I don't pay my ${state.name} challan?`,
      a: `Unpaid challans in ${state.name} can result in: (1) Vehicle registration renewal blocked, (2) Detention at police checkpoints, (3) Higher fines over time, (4) Court summons for serious violations${sm.capital ? `, typically heard at courts in and around ${sm.capital}` : ''}. The ${state.authority} flags vehicles with multiple pending challans, so settle promptly to avoid escalation.`,
    },
    {
      q: `Can I contest a wrong challan in ${state.name}?`,
      a: `Yes. If a challan has been issued incorrectly in ${state.name} — wrong vehicle, incorrect offence, or camera error — you can contest it through the ${state.authority}. ChallanSetu helps you prepare the documentation and guides you through the appeal process.`,
    },
    {
      q: `Is there a time limit to pay ${state.name} e-challan?`,
      a: `${state.name} e-challans generally have a 60–90 day payment window before the case is sent to court. Once in court, additional legal fees apply. It is best to check and settle challans within 30 days of receiving them.`,
    },
    {
      q: `Can a challan affect vehicle registration renewal in ${state.name}?`,
      a: `Yes. In ${state.name}, pending challans can block your vehicle's RC (Registration Certificate) renewal. The RTO checks for outstanding challans before processing renewals. ChallanSetu helps you clear all pending challans before renewal.`,
    },
    {
      q: `Is it safe to settle a challan through ChallanSetu?`,
      a: `Yes. ChallanSetu uses the official Lok Adalat process — a Government of India legal mechanism — to settle traffic challans legally and hassle-free. The process is 100% legal and transparent.`,
    },
    {
      q: `How long does challan settlement take in ${state.name}?`,
      a: `After you submit your vehicle number, ChallanSetu fetches your challan details immediately. The Lok Adalat settlement process typically takes 4–8 weeks — we handle all paperwork, court filings, and follow-ups for you.`,
    },
  ];

    const pageUrl = `/e-challan/${slug}`;
  const { meta, cityList, title, description } = stateSeo(slug, state);
  const dateModified = STATE_PAGE_MODIFIED_ISO;

  return (
    <>
      {/* All Schema Markup */}
      <JsonLd data={breadcrumbSchema([
        { name: 'Home', url: '/' },
        { name: 'E-Challan by State', url: '/e-challan' },
        { name: state.name, url: pageUrl },
      ])} />
      <JsonLd data={webPageSchema({ title, description, url: pageUrl, dateModified })} />
      <JsonLd data={serviceSchema({
        name: `E-Challan Check & Settlement in ${state.name}`,
        description,
        url: pageUrl,
      })} />
      <JsonLd data={howToSchema({
        name: `How to Check E-Challan in ${state.name}`,
        description: `Step-by-step guide to check and settle pending traffic challans in ${state.name}`,
        steps: [
          { name: 'Enter Vehicle Number', text: `Enter your ${state.rtoCode}-registered vehicle number in the form above.` },
          { name: 'View Pending Challans', text: 'We fetch all pending challans linked to your vehicle, offence details, and fine amounts.' },
          { name: 'Check Lok Adalat Eligibility', text: `We check if your ${state.name} challan qualifies for legal Lok Adalat settlement.` },
          { name: 'Get Expert Guidance', text: 'Our team guides you through the full legal settlement process — no court visit required.' },
        ],
      })} />
      <JsonLd data={faqSchema(faqs)} />
      <SiteHeader />
      <main className="flex-1">
        <div className="relative">

          {/* Hero — sticky on mobile, slides under content sheet as user scrolls */}
          <section
            className="sticky top-[104px] z-0 sm:relative sm:top-auto sm:z-auto text-white overflow-hidden py-12 sm:py-16"
            style={{ background: 'linear-gradient(145deg, #1c1c24 0%, #252530 50%, #1a1a22 100%)' }}
          >
            <div className="absolute inset-0">
              <Image
                src={state.image}
                alt={`${state.name} e-challan check online | ${state.rtoCode} traffic challan status | ${state.authority}`}
                fill
                sizes="100vw"
                className="object-cover object-top opacity-10"
                priority
              />
            </div>
            <div className="absolute inset-0 pattern-dots opacity-10" />
            <div className="absolute top-0 right-0 w-[250px] sm:w-[500px] h-[250px] sm:h-[500px] bg-yellow-400/10 rounded-full blur-3xl -translate-y-1/3 translate-x-1/4" />
            <div className="relative container-app">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-amber-400 text-xs font-semibold mb-3">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                  {state.authority}
                </span>
                <span className="text-white/30">·</span>
                <span>RTO: {state.rtoCode}</span>
                {meta?.capital && (
                  <>
                    <span className="text-white/30">·</span>
                    <span>Capital: {meta.capital}</span>
                  </>
                )}
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight mb-3" style={{ color: '#f5c842' }}>
                {state.name} E-Challan Check & Settlement
              </h1>
              <p className="text-gray-300 text-sm sm:text-base max-w-xl mb-2 leading-relaxed">
                {state.description}
              </p>
              {meta?.majorCities?.length > 0 && (
                <p className="text-amber-400/70 text-xs mb-6">
                  Covering: {meta.majorCities.join(' · ')}
                </p>
              )}
              <HeroForm showCalculatorLink={false} source="city_page" city={state.name} buttonLabel="Check Challan" />
            </div>
          </section>

          {/* White content sheet — rounded top corners slide over sticky hero on scroll */}
          <div className="relative z-10 bg-white rounded-t-[2rem] sm:rounded-none -mt-6 sm:mt-0" style={{ boxShadow: '0 -4px 24px rgba(0,0,0,0.18)' }}>

            {/* Common offences with fine amounts */}
            <section className="py-6 sm:py-8 bg-gray-50">
              <div className="container-app">
                <p className="text-xs font-bold tracking-[0.2em] uppercase mb-1.5 text-amber-600">Penalties</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">
                  Common Traffic Challan Offences & Fines in {state.name}
                </h2>
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 max-w-4xl">
                  {state.commonOffences.map((offence) => (
                    <div key={offence.name} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center justify-between gap-3 hover:shadow-sm transition-shadow">
                      <div className="flex items-center gap-3">
                        <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                        <span className="text-sm text-gray-700 font-medium">{offence.name}</span>
                      </div>
                      <span className="text-sm font-bold text-amber-600 whitespace-nowrap flex-shrink-0">{offence.fine}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <RenewalBanner />

            {/* How to check */}
            <section className="py-6 sm:py-8 bg-white">
              <div className="container-app max-w-4xl">
                <p className="text-xs font-bold tracking-[0.2em] uppercase mb-1.5 text-amber-600">Guide</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">
                  How to Check E-Challan in {state.name}
                </h2>
                <div className="space-y-4">
                  {[
                    `Enter your ${state.rtoCode}-registered vehicle number in the form above.`,
                    'We fetch all pending challans linked to your vehicle, offence details, fine amounts, and due dates.',
                    `Review your challans and check if you're eligible for legal settlement via Lok Adalat.`,
                    'Our team guides you through the full settlement process, legally and hassle-free.',
                  ].map((step, i) => (
                    <div key={i} className="flex gap-4 items-start">
                      <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-sm flex-shrink-0 mt-0.5">
                        {i + 1}
                      </div>
                      <p className="text-gray-600 leading-relaxed pt-1">{step}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* FAQ */}
            <section className="py-6 sm:py-8 bg-gray-50">
              <div className="container-app max-w-3xl">
                <p className="text-xs font-bold tracking-[0.2em] uppercase mb-1.5 text-amber-600">FAQ</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">
                  E-Challan {state.name} — Frequently Asked Questions
                </h2>
                <div className="space-y-3">
                  {faqs.map((faq) => (
                    <details key={faq.q} className="group bg-white rounded-2xl border border-gray-100 p-5 cursor-pointer hover:shadow-sm transition-shadow">
                      <summary className="flex items-center justify-between gap-4 list-none font-semibold text-gray-900 text-sm sm:text-base group-open:text-amber-700">
                        {faq.q}
                        <span className="text-amber-500 text-lg group-open:rotate-45 transition-transform duration-200 flex-shrink-0">+</span>
                      </summary>
                      <p className="mt-3 text-gray-600 text-sm leading-relaxed">{faq.a}</p>
                    </details>
                  ))}
                </div>
              </div>
            </section>

            {/* State-specific local enforcement content */}
            {meta?.localContent && (
              <section className="py-6 bg-white border-t border-gray-100">
                <div className="container-app max-w-4xl">
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3">
                    Traffic Challan Enforcement in {state.name}
                  </h2>
                  <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                    {meta.localContent}
                  </p>
                </div>
              </section>
            )}

            {/* Lok Adalat — targets high-demand "lok adalat {state} traffic challan" /
                "digital traffic lok adalat {state}" searches. */}
            <section className="py-6 bg-white border-t border-gray-100">
              <div className="container-app max-w-4xl">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3">
                  Lok Adalat for Traffic Challans in {state.name} (2026–2027)
                </h2>
                <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                  The <strong>National Lok Adalat</strong> is a government-backed settlement forum held
                  across {state.name} roughly four times a year — usually on the second Saturday of the
                  quarter — under the National Legal Services Authority (NALSA) and the {state.name} State
                  Legal Services Authority. In 2026 the National Lok Adalat dates were 14 March, 9 May,
                  12 September and 12 December; the next 2027 dates are announced by the {state.name} State
                  Legal Services Authority a few weeks in advance.
                </p>
                <p className="text-gray-600 text-sm sm:text-base leading-relaxed mt-3">
                  At a Lok Adalat, eligible pending traffic challans in {state.name} can be settled in a
                  single hearing — often with a large reduction or full waiver of the fine — and the
                  settlement is legally binding with no further court visits. ChallanSetu checks whether
                  your {state.rtoCode} challans are eligible and handles the entire filing and representation
                  for you.
                </p>
                <div className="grid sm:grid-cols-3 gap-3 mt-4">
                  {[
                    'Held quarterly across ' + state.name,
                    'Legally binding settlement',
                    'No court visit required',
                  ].map((t) => (
                    <div key={t} className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-100 rounded-xl">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span className="text-xs sm:text-sm text-gray-700">{t}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* What happens if unpaid */}
            <section className="py-6 bg-white border-t border-gray-100">
              <div className="container-app max-w-4xl">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">
                  What Happens if You Don't Pay {state.name} Challan?
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {[
                    { title: 'RC Renewal Blocked', desc: `Your ${state.rtoCode} vehicle's RC renewal will be blocked until all pending challans are cleared.` },
                    { title: 'Checkpoint Detention', desc: 'Traffic police can detain your vehicle at checkpoints for unpaid challans.' },
                    { title: 'Escalating Fines', desc: 'Court fees and legal costs add up over time, making the final amount much higher.' },
                    { title: 'Court Summons', desc: 'Serious violations can lead to court summons and possible criminal proceedings.' },
                  ].map((item) => (
                    <div key={item.title} className="flex gap-3 p-4 bg-red-50 border border-red-100 rounded-xl">
                      <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-gray-900 text-sm mb-1">{item.title}</p>
                        <p className="text-xs text-gray-600 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Drink & Drive Cross-link */}
            <section className="py-5 bg-amber-50 border-y border-amber-100">
              <div className="container-app max-w-4xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-gray-900">Got a Drink & Drive Challan in {state.name}?</p>
                  <p className="text-sm text-gray-600 mt-1">Section 185 cases need expert legal guidance. We help you understand your options.</p>
                </div>
                <Link
                  href="/drink-and-drive"
                  className="shrink-0 inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white font-bold px-5 py-2.5 rounded-xl transition-colors text-sm"
                >
                  Get Legal Help →
                </Link>
              </div>
            </section>

            {/* Motor Insurance Cross-link */}
            <section className="py-5 bg-white border-t border-gray-100">
              <div className="container-app max-w-4xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-gray-900">Is your vehicle insurance still valid?</p>
                  <p className="text-sm text-gray-600 mt-1">Check motor insurance status free via VAHAN. Compare and renew online quickly.</p>
                </div>
                <Link
                  href="/motor-insurance"
                  className="shrink-0 inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-500 text-gray-900 font-bold px-5 py-2.5 rounded-xl transition-colors text-sm"
                >
                  Check Insurance Status →
                </Link>
              </div>
            </section>

            {/* Blog Internal Links — only real existing pages */}
            <section className="py-6 bg-white border-t border-gray-100">
              <div className="container-app max-w-4xl">
                <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-amber-500" />
                  Helpful Guides on Challan Settlement
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { href: '/blog/lok-adalat-challan-settlement', label: 'What is Lok Adalat & How it Settles Challans' },
                    { href: '/blog/what-happens-if-you-dont-pay-challan', label: 'What Happens if You Don\'t Pay Challan?' },
                    { href: '/blog/court-challan-vs-online-challan', label: 'Court Challan vs Online Challan — Key Differences' },
                    { href: '/how-it-works', label: 'How ChallanSetu Works — Step by Step' },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-2 p-3 border border-gray-100 rounded-lg hover:border-amber-300 hover:bg-amber-50 transition-colors text-sm font-medium text-gray-700"
                    >
                      <span className="text-amber-500">→</span>
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </section>

            {/* Official Portal Link */}
            <section className="py-5 bg-white border-t border-gray-100">
              <div className="container-app max-w-4xl">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">
                  Official {state.name} E-Challan Portal
                </h2>
                <p className="text-gray-600 text-sm mb-4">
                  You can also check and pay challans directly on the official government portal. ChallanSetu helps you understand your options and settle eligible challans legally and hassle-free.
                </p>
                <a
                  href={state.portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-gray-200 rounded-xl px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 text-blue-500" />
                  {state.portalName}
                </a>
              </div>
            </section>

            {/* City Settlement Page Link (if available) */}
            {state.cityPageSlug && (
              <section className="py-6 bg-amber-50 border-y border-amber-100">
                <div className="container-app max-w-4xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-gray-900">Need help settling your {state.name} challan?</p>
                    <p className="text-sm text-gray-600 mt-1">
                      Get expert legal guidance tailored to {state.name} courts & Lok Adalat process.
                    </p>
                  </div>
                  <Link
                    href={`/${state.cityPageSlug}/challan-settlement`}
                    className="shrink-0 inline-flex items-center gap-2 bg-amber-400 hover:bg-amber-500 text-gray-900 font-bold px-5 py-2.5 rounded-xl transition-colors text-sm"
                  >
                    Settle {state.name} Challan →
                  </Link>
                </div>
              </section>
            )}

            {/* Related States — rich anchor text for SEO */}
            {state.relatedStates && state.relatedStates.length > 0 && (
              <section className="py-6 bg-gray-50 border-t border-gray-100">
                <div className="container-app max-w-4xl">
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Check E-Challan in Nearby States</h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {state.relatedStates.map((relatedSlug) => {
                      const related = STATES[relatedSlug];
                      const relatedMeta = STATE_META[relatedSlug];
                      if (!related) return null;
                      return (
                        <Link
                          key={relatedSlug}
                          href={`/e-challan/${relatedSlug}`}
                          className="flex items-start gap-3 p-3 bg-white border border-gray-200 rounded-xl hover:border-amber-400 hover:bg-amber-50 transition-colors group"
                        >
                          <span className="text-amber-500 mt-0.5 text-lg flex-shrink-0">→</span>
                          <div>
                            <p className="font-bold text-gray-900 text-sm group-hover:text-amber-700 transition-colors">
                              {related.name} E-Challan Check ({related.rtoCode})
                            </p>
                            {relatedMeta?.majorCities && (
                              <p className="text-xs text-gray-500 mt-0.5">
                                {relatedMeta.majorCities.slice(0, 3).join(', ')}
                              </p>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}

            {/* Bottom CTA */}
            <section className="py-8 text-white relative overflow-hidden" style={{ background: 'linear-gradient(145deg, #1c1c24 0%, #252530 50%, #1a1a22 100%)' }}>
              <div className="absolute inset-0 pattern-dots opacity-10" />
              <div className="absolute top-0 right-0 w-[200px] h-[200px] bg-yellow-400/10 rounded-full blur-3xl -translate-y-1/3 translate-x-1/4" />
              <div className="container-app relative text-center max-w-2xl">
                <CheckCircle2 className="w-10 h-10 text-amber-400 mx-auto mb-4" />
                <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight mb-3">
                  Got a challan in {state.name}?
                </h2>
                <p className="text-white/60 mb-8">
                  Enter your vehicle number to check status and get expert guidance on settlement options.
                </p>
                <div className="max-w-xl mx-auto">
                  <HeroForm
                    showCalculatorLink={false}
                    source="city_page"
                    city={state.name}
                    buttonLabel="Check My Challan"
                  />
                </div>
              </div>
            </section>

            <Footer />
          </div> {/* end content sheet */}
        </div> {/* end sticky wrapper */}
      </main>
    </>
  );
}
