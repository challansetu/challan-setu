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
    localContent: 'In Delhi, traffic e-challans are issued by the Delhi Traffic Police, which operates an integrated surveillance network of AI-based cameras, speed guns and Automatic Number Plate Recognition (ANPR) systems at major junctions such as Rajouri Garden, Dhaula Kuan and ITO, along with red light violation detection cameras at hundreds of signalised junctions linked to Delhi Police control rooms. Violations are auto-detected and an e-challan is sent by SMS to the registered owner, often without any officer present on the road. On the highway side, the Delhi Traffic Police has integrated the National Highways Authority of India ANPR cameras on the Delhi-Dehradun Expressway with the eChallan system, through which more than 1,000 overspeeding challans and notices have already been issued. Pending and compoundable challans can be resolved at the district courts, and the Delhi State Legal Services Authority (DSLSA), working with the Delhi Traffic Police, organises National Lok Adalats and Special Traffic Lok Adalats with benches at seven district court complexes, namely Tis Hazari, Patiala House, Saket, Rohini, Dwarka, Karkardooma and Rouse Avenue. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). For a Delhi challan, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'maharashtra': {
    capital: 'Mumbai',
    majorCities: ['Mumbai', 'Pune', 'Nagpur', 'Thane', 'Nashik'],
    localContent: 'In Maharashtra, traffic e-challans are issued by the Mumbai Traffic Police under the Mumbai Police Commissionerate, by the Pune Traffic Police and Nagpur Traffic Police in their own commissionerates, and by the Maharashtra Highway Police along expressway and national highway corridors. The flagship enforcement project is the Intelligent Traffic Management System on the Mumbai-Pune Expressway, launched in July 2024, which uses roughly 40 gantries fitted with CCTV cameras, speed detection, Automatic Number Plate Recognition (ANPR) and weigh-in-motion sensors feeding a central command and control centre. In its first year the AI cameras on this corridor generated close to 27.76 lakh e-challans valued at about 470 crore rupees, drawing public attention to very low recovery rates. Camera-based challans also operate across major Mumbai, Pune and Nagpur junctions. A pending, compoundable challan can be contested or paid at the local District and Sessions Court, or settled at a Lok Adalat organised by the Maharashtra State Legal Services Authority (MSLSA), which holds both physical and e-Lok Adalat sittings for traffic matters with no court fee. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). For a Maharashtra challan, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'uttar-pradesh': {
    capital: 'Lucknow',
    majorCities: ['Lucknow', 'Noida', 'Agra', 'Kanpur', 'Varanasi'],
    localContent: 'In Uttar Pradesh, traffic e-challans are issued by the Uttar Pradesh Traffic Police, a wing of the state police, across major cities and districts including Lucknow, Noida, Ghaziabad, Kanpur, Agra, Varanasi, Prayagraj and Meerut. Enforcement relies heavily on AI driven Automatic Number Plate Recognition (ANPR) cameras, with Lucknow alone deploying more than 600 ANPR and AI cameras across roads such as Faizabad Road, Kanpur Road and Sitapur Road, along with heavy coverage around Hazratganj and Gomti Nagar. High speed corridors are closely watched, among them the Yamuna Expressway, the Lucknow to Agra Expressway, the Noida to Greater Noida Expressway and NH-9, where cameras capture overspeeding, red light jumping and helmet violations. Challans are adjudicated at the District and Sessions Courts in each district, such as the court complex at Surajpur in Gautam Buddh Nagar that serves Noida. The Uttar Pradesh State Legal Services Authority (UPSLSA) organises Lok Adalat sittings, where eligible compoundable traffic challans can be settled at district court complexes without court fees. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'karnataka': {
    capital: 'Bengaluru',
    majorCities: ['Bengaluru', 'Mysuru', 'Hubballi', 'Mangaluru'],
    localContent: 'In Karnataka, e-challans are issued by the state traffic police, led by the Bengaluru Traffic Police, with enforcement also active in Mysuru, Mangaluru, Hubballi-Dharwad and Belagavi. Bengaluru runs one of the largest automated setups in the country, with around 250 Automatic Number Plate Recognition (ANPR) cameras and close to 80 violation detection cameras linked to an Intelligent Traffic Management System covering roughly 50 major junctions. Flagged violations are reviewed before an e-challan is generated and an SMS is sent to the vehicle owner. Between January and April 2025 the city issued more than 20 lakh challans, and the Bengaluru Traffic Police collected a record 251.26 crore rupees in fines during 2025. Under a 70 crore rupee project, AI based cameras are being extended to major highways, with the first phase covering accident prone zones such as Srirangapatna, the Bengaluru airport road, Ramanagara and Attibele. Compoundable traffic cases are taken up by the District and Sessions Courts under the High Court of Karnataka. The Karnataka State Legal Services Authority (KSLSA) runs Lok Adalat sittings, and at a National Lok Adalat in 2026 about 19.13 lakh traffic challan cases were settled across the state. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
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
    localContent: 'In Kerala, traffic e-challans are driven mainly by the Motor Vehicles Department (MVD) along with the Kerala Police, covering cities such as Thiruvananthapuram, Kochi, Kozhikode and Thrissur. The fully automated enforcement network was set up under the Safe Kerala project, which installed 726 cameras at a cost of 230 crore rupees, including 675 AI cameras, four fixed speed cameras, four mobile speed cameras, 18 red light cameras and 25 parking cameras. These cameras use Automatic Number Plate Recognition (ANPR) to detect violations on highways and city roads, after which an e-challan is generated and sent by SMS to the registered owner, usually within a few days. In the financial year that ended on 31 March 2025, fines worth about 273 crore rupees were imposed through camera based e-challans, of which around 150 crore rupees had been collected. Compoundable traffic cases are handled by the District and Sessions Courts under the High Court of Kerala at Ernakulam. The Kerala State Legal Services Authority (KELSA) organises Lok Adalat sittings where eligible traffic challans can be settled amicably. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'haryana': {
    capital: 'Chandigarh',
    majorCities: ['Gurgaon', 'Faridabad', 'Ambala', 'Panipat', 'Karnal'],
    localContent: 'In Haryana, e-challans are issued by the Haryana Police and district traffic police units across cities such as Gurugram, Faridabad, Karnal, Ambala, Panipat and Sonipat. A major focus has been National Highway 44 (NH-44), where an automated enforcement project was launched on 25 January 2025 from a Central Control Room in Karnal. The system uses 128 CCTV cameras installed at 19 locations, including nine locations fitted with Automatic Number Plate Recognition (ANPR) cameras, and it generated nearly 4.85 lakh online challans along the Ambala to Sonipat stretch during 2025. To improve transparency, Haryana rolled out a Next Gen E-Challan system from 16 June 2026 to make enforcement more time-bound and accountable. Traffic cases that are not paid can be sent to the courts, and compoundable challans are commonly taken up by the District and Sessions Courts, with the High Court of Punjab and Haryana at Chandigarh as the senior court for the state. The Haryana State Legal Services Authority (HSLSA) organises Lok Adalat sittings where eligible traffic challans can be settled by compromise. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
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
    localContent: 'In Gujarat, traffic e-challans are issued by the state Gujarat Police and the city traffic police of Ahmedabad, Surat, Vadodara and Rajkot, working with the Ahmedabad Municipal Corporation (AMC) on camera infrastructure. These cities run red light violation detection and speed cameras with Automatic Number Plate Recognition (ANPR) feeding centralised city command centres and a unified Gujarat e-challan portal. The Ahmedabad-Vadodara Expressway (National Expressway 1) is among the most ANPR-dense corridors in the country, and NH-48 through Surat along with state highways near Rajkot and Bhavnagar also carry camera enforcement. In 2026 the Ahmedabad Traffic Police resumed on-the-spot fines for wrong-side driving, overspeeding and signal jumping alongside automated CCTV challans to curb rising accidents. A pending, compoundable challan can be taken to the District and Sessions Court, or settled at a Lok Adalat organised by the Gujarat State Legal Services Authority (GSLSA), where court challans can also be resolved and settlements carry the force of a decree; in recent National Lok Adalat sittings Gujarat disposed of several lakh e-challan cases. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). For a Gujarat challan, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'madhya-pradesh': {
    capital: 'Bhopal',
    majorCities: ['Bhopal', 'Indore', 'Gwalior', 'Jabalpur', 'Rewa'],
    localContent: 'In Madhya Pradesh, e-challans are issued by the Madhya Pradesh Traffic Police under the Madhya Pradesh Police, with the busiest camera enforcement concentrated in Indore, Bhopal, Gwalior and Jabalpur, and growing coverage in Ujjain and Dewas. The state runs a Vehicle Detection Portal (VDP) that stores data from Automatic Number Plate Recognition (ANPR) cameras installed across eleven cities, allowing speeding, signal jumping and helmet violations to be detected automatically and linked to a vehicle registration number. During 2025 the Bhopal traffic police launched a special drive against motorists who tamper with number plates to dodge CCTV and ANPR surveillance. Pending challans can be contested or compounded at the local District and Sessions Court, while the Madhya Pradesh State Legal Services Authority (MPSLSA) organises National Lok Adalat sittings at district court complexes where traffic cases are settled quickly and often without added interest. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December), giving motorists a regular, official route to clear old fines. Required papers usually include the challan notice, the vehicle RC and valid insurance. To stay compliant, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'west-bengal': {
    capital: 'Kolkata',
    majorCities: ['Kolkata', 'Asansol', 'Siliguri', 'Durgapur', 'Howrah'],
    localContent: 'In West Bengal, traffic e-challans within the Kolkata Metropolitan area are issued by the Kolkata Traffic Police, while the West Bengal Traffic Police handles district-level enforcement, state highways and national highway corridors. In 2025 the state launched Sanjog, a unified e-challan portal shared by the Transport Department, Kolkata Police and West Bengal Police, bringing handheld-device and camera-based challans onto one platform. AI-enabled CCTV and Automatic Number Plate Recognition (ANPR) cameras at key junctions detect offences such as red light jumping and overspeeding across Kolkata, Asansol, Siliguri and Durgapur, with frequent challan zones including AJC Bose Road, the EM Bypass, VIP Road and NH-12 on the Kolkata to Siliguri stretch. Violators receive SMS and email alerts linked to the vehicle registration number. A pending, compoundable challan can be settled at a Lok Adalat organised by the West Bengal State Legal Services Authority (WBSLSA), which runs sittings at the Calcutta High Court and the district courts with no court fee, and very large volumes of traffic and petty cases are routinely cleared through these sittings. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). For a West Bengal challan, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'bihar': {
    capital: 'Patna',
    majorCities: ['Patna', 'Gaya', 'Muzaffarpur', 'Bhagalpur'],
    localContent: 'In Bihar, traffic e-challans are issued by the state traffic police under the Bihar Transport Department, with Patna as the main enforcement hub. The department has rolled out an AI-enabled system using CCTV cameras with Automatic Number Plate Recognition (ANPR) at dozens of intersections across 26 districts, automatically generating challans for offences such as riding without a helmet and triple riding, and has extended AI-based e-challan detection to 41 toll plazas statewide including Patna. Enforcement is being strengthened further with more than 7,000 body-worn cameras for traffic personnel and new interceptor vehicles deployed to patrol the national highway network. Under the Bihar One Time Traffic Challan Settlement Scheme, 2026, and guidelines issued by the Patna High Court, compoundable challans are being disposed of through Lok Adalats organised by the Bihar State Legal Services Authority (BSLSA), headquartered at Budh Marg in Patna, with District Legal Services Authority benches led by the Principal District and Sessions Judge; one recent special sitting ran 30 benches at Gandhi Maidan in Patna. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). For a Bihar challan, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'andhra-pradesh': {
    capital: 'Amaravati',
    majorCities: ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati'],
    localContent: 'In Andhra Pradesh, e-challans are issued by the Andhra Pradesh Traffic Police, either by officers using handheld devices connected to the national Parivahan network or through automated CCTV and Automatic Number Plate Recognition (ANPR) cameras. Enforcement is strongest in Visakhapatnam, the main hub for city wide camera coverage, followed by Vijayawada, with additional deployment in Guntur and Tirupati. Camera and speed based detection is active on busy highway stretches, including National Highway 16 (NH-16, the Chennai to Kolkata corridor) and National Highway 65 (NH-65, the Hyderabad to Vijayawada corridor), as well as high traffic roads such as Beach Road in Visakhapatnam, where overspeeding and overloading are common targets. Violations are recorded electronically and a challan is sent to the vehicle owner, with payment generally due within 60 days. Compoundable traffic cases that reach the courts are taken up by the District and Sessions Courts under the High Court of Andhra Pradesh at Amaravati. The Andhra Pradesh State Legal Services Authority (APSLSA) conducts Lok Adalat sittings where eligible traffic challans can be settled through compromise. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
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
    localContent: 'In Chhattisgarh, traffic e-challans are issued by the state traffic police, with the heaviest automated enforcement in Raipur and Bhilai. Raipur relies on CCTV and ANPR cameras built into its Smart City surveillance network, covering points such as Telibandha, Shankar Nagar and Jaistambh Chowk, while speed and number-plate cameras also watch the NH-53 stretch passing through the city. Officers additionally issue challans on handheld devices, and in July 2026 the Raipur police added fifty new e-challan machines and began issuing no-parking challans digitally. A violation detected by camera is auto-linked to the vehicle registration number and sent to the owner. Pending challans can be taken up at the local District and Sessions Court, while the Chhattisgarh State Legal Services Authority (CGSLSA), headquartered in Bilaspur, runs National Lok Adalat sittings that settle traffic challans alongside other pre-litigation matters in a single-day hearing. At the fourth National Lok Adalat held on 12 December 2026, courts across the state, including Raipur, settled more than sixty-seven lakh cases. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December), so motorists get a regular official window to clear dues. To stay on the right side of the law, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'uttarakhand': {
    capital: 'Dehradun',
    majorCities: ['Dehradun', 'Haridwar', 'Rishikesh', 'Haldwani'],
    localContent: 'Traffic e-challans in Uttarakhand are issued by the Uttarakhand Traffic Police under the Uttarakhand Police, covering Dehradun, Haridwar, Haldwani, Roorkee and Rishikesh. Enforcement combines handheld devices used by officers with automated CCTV and ANPR cameras, and Dehradun alone has more than 100 cameras linked to the e-challan system. In 2025 the authorities strengthened monitoring with a mobile task force and additional ANPR installations, and the Delhi to Dehradun Expressway now uses ANPR cameras tied to automated overspeeding notices. Key highway enforcement zones include NH-58 toward Badrinath, NH-72 around Haridwar and NH-73 between Dehradun and Rishikesh. Reports indicate the state issued more than eight lakh transport challans in the 2025-26 financial year, with cameras doing most of the detection and Dehradun seeing a sharp year on year rise in cases. Contested challans are adjudicated before the District and Sessions Court in Dehradun and the courts in each district. The Uttarakhand State Legal Services Authority (UKSLSA) runs Lok Adalat sittings, including monthly district sittings, where traffic challans can be settled amicably, and the National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). To stay compliant, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'himachal-pradesh': {
    capital: 'Shimla',
    majorCities: ['Shimla', 'Dharamshala', 'Manali', 'Solan'],
    localContent: 'In Himachal Pradesh, e-challans are issued by the Himachal Pradesh Police, with enforcement focused on the hill routes into Shimla, Manali and Dharamshala where CCTV and ANPR cameras catch speeding on descents and helmet-less riding. The state has set up Intelligent Traffic Management Systems (ITMS) at around seventy-five locations, and in 2025 the Transport Department rolled out CCTV-based monitoring that automatically challans vehicles driving without valid permits or documents on the Kalka-Shimla and Kullu-Manali National Highways, with high-definition cameras at points such as the Sanwara toll gate on NH-5. Enforcement has scaled sharply, with about 13,32,128 challans issued through 2025, and the Himachal Pradesh High Court has asked the state to submit a plan to clear roughly 2.60 lakh pending traffic challans. Cases can be contested or compounded at the local District and Sessions Court, while the Himachal Pradesh State Legal Services Authority (HPSLSA) organises Lok Adalats, including special sittings for motor vehicle challan cases, where eligible fines are settled by mutual agreement. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December), giving riders and drivers a predictable, official route to settle old fines. To stay compliant, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'goa': {
    capital: 'Panaji',
    majorCities: ['Panaji', 'Margao', 'Vasco', 'Mapusa'],
    localContent: 'In Goa, traffic e-challans are issued by the Goa Traffic Police, which has rolled out an AI-based traffic management system that automatically detects violations and sends electronic challans to the registered owner. ANPR cameras are installed on busy beach approach roads, highway junctions and within the Panaji (Panjim) city limits, and the system can also flag vehicles lacking valid insurance, a pollution-under-control certificate or paid road tax. Enforcement in the capital has drawn judicial attention, with the High Court directing Imagine Panaji Smart City Development Limited (IPSCDL) and the state to upgrade and add ANPR cameras along D.B. Road and the stretch from Mermaid Garden to Santa Monica Jetty. Pending challans can be contested or compounded at the District and Sessions Court, which for North Goa shifted in March 2025 to the new complex at Merces, Tiswadi, near Panaji. The Goa State Legal Services Authority (GSLSA), based at the High Court building in Porvorim, organises National Lok Adalat sittings through the district legal services authorities where compoundable traffic cases are settled quickly. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December), giving motorists a regular official route to clear old fines. To stay compliant, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'jammu-kashmir': {
    capital: 'Srinagar/Jammu',
    majorCities: ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla'],
    localContent: 'Traffic e-challans in the Union Territory of Jammu and Kashmir are issued by the Jammu and Kashmir Traffic Police, with Srinagar and Jammu as the two principal enforcement cities. The Union Territory has moved to a fully digital, 100 per cent e-challaning system integrated with an instant payment gateway, and in 2025 the traffic police issued close to 15 lakh digital fines. Enforcement uses electronic devices approved under Rule 167A of the Central Motor Vehicles Rules, including CCTV, speed cameras, ANPR systems and body cameras, and Srinagar operates an ANPR based system to monitor parking across key commercial areas. In a notable 2025 ruling, a Srinagar traffic court quashed challans issued through personal mobile phones, reinforcing that only certified, integrated devices may be used. Contested challans are adjudicated before the traffic courts and the District and Sessions Courts in Srinagar and Jammu. The Jammu and Kashmir Legal Services Authority (JKLSA), through the District Legal Services Authorities in Srinagar and Jammu, holds Special Lok Adalat sittings where large numbers of traffic challans are settled amicably, and the National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). To stay compliant, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'ladakh': {
    capital: 'Leh',
    majorCities: ['Leh', 'Kargil'],
    localContent: 'In the Union Territory of Ladakh, traffic e-challans are issued by the Ladakh Police and its traffic wing, with enforcement concentrated around the main town of Leh and other populated areas. The Union Territory is integrated with the national Parivahan e-challan system, so motorists can check the status of a notice and pay the penalty online. Enforcement is carried out largely through handheld e-challan devices used by officers on the road, supported by camera based detection where such infrastructure has been installed, covering violations such as overspeeding, signal jumping and driving without valid documents. Challans that are not paid or contested within the stipulated period may be forwarded for adjudication, and compoundable cases are generally referred to the District and Sessions Court. For motorists who want a quicker and cheaper resolution, the Ladakh Legal Services Authority (LLSA) organises Lok Adalat sittings across the Union Territory where pending traffic challans can be settled amicably. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the Union Territory traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'manipur': {
    capital: 'Imphal',
    majorCities: ['Imphal', 'Bishnupur', 'Churachandpur'],
    localContent: 'In Manipur, traffic e-challans are issued by the Manipur Police and its traffic wing together with the Transport Department, with enforcement concentrated around the capital, Imphal, and other major towns. The state is integrated with the national Parivahan e-challan system, so motorists can check the status of a notice and pay the penalty online. Enforcement is carried out largely through handheld e-challan devices used by officers on the road, supported by camera based detection where such infrastructure has been installed, covering violations such as overspeeding, signal jumping and riding without a helmet. Challans that are not paid or contested within the stipulated period may be forwarded for adjudication, and compoundable cases are generally referred to the District and Sessions Court. For motorists who want a quicker and cheaper resolution, the Manipur State Legal Services Authority (MASLSA) organises Lok Adalat sittings where pending traffic challans can be settled amicably. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'meghalaya': {
    capital: 'Shillong',
    majorCities: ['Shillong', 'Tura', 'Nongstoin'],
    localContent: 'In Meghalaya, traffic e-challans are issued by the Meghalaya Police and its traffic wing, with enforcement concentrated around the capital, Shillong, and other major towns. The state is integrated with the national Parivahan e-challan system, so motorists can check the status of a notice and pay the penalty online. Enforcement is carried out largely through handheld e-challan devices used by officers on the road, supported by camera based detection where such infrastructure has been installed, covering violations such as overspeeding, signal jumping and driving without valid documents. Challans that are not paid or contested within the stipulated period may be forwarded for adjudication, and compoundable cases are generally referred to the District and Sessions Court. For motorists who want a quicker and cheaper resolution, the Meghalaya State Legal Services Authority (MSLSA) organises Lok Adalat sittings where pending traffic challans can be settled amicably. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'nagaland': {
    capital: 'Kohima',
    majorCities: ['Kohima', 'Dimapur', 'Mokokchung'],
    localContent: 'In Nagaland, traffic e-challans are issued by the Nagaland Police and its traffic wing, with enforcement concentrated around the capital, Kohima, and other major towns. The state has adopted the e-challan platform developed by the National Informatics Centre, which is integrated with the national Parivahan e-challan system, so motorists can check the status of a notice and pay the penalty online, including through digital methods such as QR code based payments. Enforcement is carried out largely through handheld e-challan devices used by officers on the road, supported by camera based detection where such infrastructure has been installed, covering violations such as overspeeding, signal jumping and driving without valid documents. Challans that are not paid or contested within the stipulated period may be forwarded for adjudication, and compoundable cases are generally referred to the District and Sessions Court. For motorists who want a quicker and cheaper resolution, the Nagaland State Legal Services Authority (NSLSA) organises Lok Adalat sittings where pending traffic challans can be settled amicably. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'tripura': {
    capital: 'Agartala',
    majorCities: ['Agartala', 'Dharmanagar', 'Udaipur'],
    localContent: 'In Tripura, traffic e-challans are issued by the Tripura Traffic Police, with the densest enforcement in the capital, Agartala, which now has about 515 CCTV cameras, 43 ANPR cameras, 81 Red Light Violation Detection (RLVD) cameras, 22 smart signals and 77 Variable Message Display boards. E-challans were first introduced in Agartala in August 2020, and an Intelligent Traffic Management System (ITMS) went live in April 2022, enabling RLVD-based challan notices. Camera and speed-radar surveillance also extends along the National Highways, including NH-08 running from Agartala to Sabroom and NH-208 through Kailashahar and Khowai. A detected violation is linked to the vehicle registration number and sent to the owner. Motor vehicle challan cases can be taken up at the Court of the Chief Judicial Magistrate and at the local District and Sessions Court, while the Tripura State Legal Services Authority (TSLSA), headquartered on the East Bank of Melarmath Dighi in Agartala, constitutes Lok Adalat benches that settle traffic challan cases across all eight districts. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December), giving motorists a regular, official route to clear old fines. To stay compliant, you can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'mizoram': {
    capital: 'Aizawl',
    majorCities: ['Aizawl', 'Lunglei', 'Champhai'],
    localContent: 'In Mizoram, traffic e-challans are issued by the Mizoram Police and its traffic wing, with enforcement concentrated around the capital, Aizawl, and other major towns. The state is integrated with the national Parivahan e-challan system, so motorists can check the status of a notice and pay the penalty online. The traffic police have adopted e-challans to make the process more efficient and transparent and to improve accountability in fine collection. Enforcement is carried out largely through handheld e-challan devices used by officers on the road, supported by camera based detection where such infrastructure has been installed, covering violations such as overspeeding, signal jumping and driving without valid documents. Challans that are not paid or contested within the stipulated period may be forwarded for adjudication, and compoundable cases are generally referred to the District and Sessions Court. For motorists who want a quicker and cheaper resolution, the Mizoram State Legal Services Authority (MSLSA) organises Lok Adalat sittings where pending traffic challans can be settled amicably. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'sikkim': {
    capital: 'Gangtok',
    majorCities: ['Gangtok', 'Namchi', 'Geyzing'],
    localContent: 'In Sikkim, traffic e-challans are issued by the Sikkim Police and its traffic wing, with enforcement concentrated around the capital, Gangtok, and other major towns. The state is integrated with the national Parivahan e-challan system, so motorists can check the status of a notice and pay the penalty online. Enforcement is carried out largely through handheld e-challan devices used by officers on the road, supported by camera based detection where such infrastructure has been installed, covering violations such as overspeeding, signal jumping and driving without valid documents. An e-challan is generally expected to be cleared within the stipulated period, after which non payment may attract further action. Challans that are not paid or contested in time may be forwarded for adjudication, and compoundable cases are generally referred to the District and Sessions Court. For motorists who want a quicker and cheaper resolution, the Sikkim State Legal Services Authority (SSLSA) organises Lok Adalat sittings where pending traffic challans can be settled amicably. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'arunachal-pradesh': {
    capital: 'Itanagar',
    majorCities: ['Itanagar', 'Naharlagun', 'Pasighat'],
    localContent: 'In Arunachal Pradesh, traffic e-challans are issued by the Arunachal Pradesh Police and its traffic wing, with enforcement concentrated around the capital, Itanagar, and other major towns. The state is integrated with the national Parivahan e-challan system, so motorists can check the status of a notice and pay the penalty online. Enforcement is carried out through handheld e-challan devices used by officers on the road, and, where such infrastructure is available, through CCTV and automatic number plate recognition (ANPR) cameras that help detect violations such as overspeeding, signal jumping and driving without valid documents. Challans that are not paid or contested within the stipulated period may be forwarded for adjudication, and compoundable cases are generally referred to the District and Sessions Court. For motorists who want a quicker and cheaper resolution, the Arunachal Pradesh State Legal Services Authority (APSLSA) organises Lok Adalat sittings where pending traffic challans can be settled amicably. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'andaman-nicobar': {
    capital: 'Port Blair',
    majorCities: ['Port Blair', 'Car Nicobar'],
    localContent: 'In the Andaman and Nicobar Islands, traffic e-challans are issued by the Andaman and Nicobar Police, mainly through the traffic unit based in Port Blair, now also known as Sri Vijaya Puram. Given the limited road network spread across the islands, enforcement is a small, largely Port Blair centred operation, with regular vehicle checks and challans for violations. The territory moved to a digital system in 2025, when the Lieutenant Governor launched an e-Challan platform to give Transport Enforcement Officers and traffic police a paperless, Parivahan linked workflow with real time tracking. The Transport Department has since tightened recovery, directing that Pollution Under Control certificates and other vehicle services can be withheld from owners with unpaid challan dues. Compoundable traffic cases are taken up by the District and Sessions Court in Port Blair, and the District Legal Services Authority (DLSA), under the Andaman and Nicobar Islands State Legal Services Authority, organises Lok Adalat sittings at the District Court complex and at sub divisional courts in Mayabunder and Diglipur. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'lakshadweep': {
    capital: 'Kavaratti',
    majorCities: ['Kavaratti', 'Agatti', 'Minicoy'],
    localContent: 'In the Union Territory of Lakshadweep, traffic e-challans are issued by the Lakshadweep Police, with enforcement centred on the capital island, Kavaratti, and the other inhabited islands. The Union Territory is integrated with the national Parivahan e-challan system, so motorists can check the status of a notice and pay the penalty online. Given the small island road network, enforcement is carried out mainly through handheld e-challan devices used by officers on the road, with camera based detection used where such infrastructure is available, covering violations such as overspeeding, riding without a helmet and driving without valid documents. Challans that are not paid or contested within the stipulated period may be forwarded for adjudication, and compoundable cases are generally referred to the District and Sessions Court. For motorists who want a quicker and cheaper resolution, the Lakshadweep Legal Services Authority organises Lok Adalat sittings where pending traffic challans can be settled amicably. The National Lok Adalat is held roughly quarterly, and the 2026 dates were 14 March, 9 May, 12 September and 12 December. You can check and pay on echallan.parivahan.gov.in or the Union Territory traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'daman-diu': {
    capital: 'Daman',
    majorCities: ['Daman', 'Diu', 'Silvassa'],
    localContent: 'Daman and Diu is a small union territory where traffic e-challans are issued by the Daman and Diu Traffic Police. Enforcement combines manual checks, with officers using handheld devices during routine patrols, and digital monitoring through CCTV cameras placed at key junctions in Daman town and on Diu island. The main corridor is National Highway 48 (NH-48), which passes through the Daman area, along with market area roads and coastal routes on Diu, where helmet and seat belt rules are enforced. Because the territory is compact, the setup is modest compared with large states, but challans are recorded on the national Parivahan system so that they can be viewed and paid online. Compoundable traffic cases that go to court are handled by the District and Sessions Court, which also supports legal services work for the region. The Daman and Diu State Legal Services Authority organises Lok Adalat sittings under the Legal Services Authorities Act, 1987, where eligible traffic challans can be settled by compromise. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
  },
  'dadra-nagar-haveli': {
    capital: 'Silvassa',
    majorCities: ['Silvassa', 'Naroli', 'Samarvarni'],
    localContent: 'Dadra and Nagar Haveli is a small union territory with its headquarters at Silvassa, where traffic e-challans are issued by the local traffic police. Enforcement relies on a mix of on road checks, with officers using handheld e-challan machines to record vehicle numbers, and CCTV cameras installed at key points to capture violations. The territory has adopted a paperless e-challan system linked to the national Parivahan network, so drivers can view and clear pending fines online, with challans normally expected to be settled within about 60 days before additional penalties apply. Because the area is compact and industrial, enforcement centres on Silvassa town and the roads connecting it to the surrounding region. Compoundable traffic cases that reach the courts are handled by the District and Sessions Court at Silvassa. The Dadra and Nagar Haveli State Legal Services Authority, which functions from the District and Sessions Court in Silvassa under the Legal Services Authorities Act, 1987, organises Lok Adalat sittings where eligible traffic challans can be settled by compromise. The National Lok Adalat is held roughly quarterly (the 2026 dates were 14 March, 9 May, 12 September and 12 December). You can check and pay on echallan.parivahan.gov.in or the state traffic police portal, or settle eligible challans legally through Lok Adalat with ChallanSetu.',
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
