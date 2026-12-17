export interface MembershipTermItem {
  id: number;
  title: string;
  english: string;
  bengali: string;
}

export const MEMBERSHIP_TERMS: MembershipTermItem[] = [
  {
    id: 1,
    title: '1. Eligibility and accuracy of information / যোগ্যতা ও তথ্যের সঠিকতা',
    english:
      'I am 18 years of age or above, and all the information I have given in this application is true and complete. I understand that false or misleading information may lead to cancellation of my application or membership.',
    bengali:
      'আমার বয়স ১৮ বছর বা তার বেশি এবং এই আবেদনে আমি যে তথ্য দিয়েছি তা সত্য ও সম্পূর্ণ। আমি জানি, মিথ্যা বা বিভ্রান্তিকর তথ্য দিলে আমার আবেদন বা সদস্যপদ বাতিল হতে পারে।',
  },
  {
    id: 2,
    title: '2. Acceptance of the Constitution / সংবিধান মেনে নেওয়া',
    english:
      'I have read, or have had read out to me, the Constitution of the Society, and I agree to follow it, the Society’s rules and its lawful decisions.',
    bengali:
      'আমি সংঘের সংবিধান পড়েছি (বা আমাকে পড়ে শোনানো হয়েছে) এবং সংবিধান, সংঘের নিয়মাবলি ও আইনসম্মত সিদ্ধান্ত মেনে চলতে সম্মত আছি।',
  },
  {
    id: 3,
    title: '3. Admission by the Executive Committee / কার্যকরী সমিতি কর্তৃক ভর্তি',
    english:
      'I understand that submitting this application does not make me a member. Membership begins only when the Executive Committee approves my application, the admission fee is paid and my name is entered in the membership register. The Executive Committee may decline an application, recording its decision.',
    bengali:
      'আমি জানি, এই আবেদন জমা দিলেই আমি সদস্য হব না। কার্যকরী সমিতি আবেদন অনুমোদন করলে, ভর্তির ফি জমা দিলে এবং সদস্য-তালিকায় আমার নাম নথিভুক্ত হলে তবেই সদস্যপদ শুরু হবে। কার্যকরী সমিতি সিদ্ধান্ত লিখে রেখে আবেদন নাকচ করতে পারে।',
  },
  {
    id: 4,
    title: '4. Fees and subscription / ফি ও চাঁদা',
    english:
      'I will pay the admission fee and the subscription fixed by the Society from time to time, within the due dates, and I will take a receipt for every payment. Fees paid are not refundable unless the Executive Committee decides otherwise. I understand that unpaid dues may affect my good standing and my right to vote.',
    bengali:
      'সংঘ সময়ে সময়ে যে ভর্তির ফি ও চাঁদা নির্ধারণ করবে তা আমি নির্দিষ্ট সময়ের মধ্যে দেব এবং প্রতিটি অর্থপ্রদানের রসিদ নেব। কার্যকরী সমিতি অন্যরকম সিদ্ধান্ত না নিলে প্রদত্ত ফি ফেরতযোগ্য নয়। আমি জানি, বকেয়া থাকলে সদস্য হিসেবে আমার নিয়মিত মর্যাদা ও ভোটাধিকার ক্ষতিগ্রস্ত হতে পারে।',
  },
  {
    id: 5,
    title: '5. Voting and elected office / ভোটাধিকার ও নির্বাচিত পদ',
    english:
      'I understand that only ordinary members in good standing may vote. To stand for election to the Executive Committee, a member must have completed the required period of membership (at present three years) and be in good standing. Honorary members do not vote or hold elected office unless the rules provide otherwise.',
    bengali:
      'আমি জানি, শুধুমাত্র নিয়মিত মর্যাদায় থাকা সাধারণ সদস্যরাই ভোট দিতে পারেন। কার্যকরী সমিতির নির্বাচনে প্রার্থী হতে হলে নির্ধারিত সময়কাল (বর্তমানে তিন বছর) সদস্য থাকা এবং নিয়মিত মর্যাদায় থাকা আবশ্যক। নিয়মে অন্যরকম না থাকলে সাম্মানিক সদস্যরা ভোট দিতে বা নির্বাচিত পদে থাকতে পারেন না।',
  },
  {
    id: 6,
    title: '6. Conduct / আচরণ',
    english:
      'I will treat members, volunteers, beneficiaries and the public with respect. I will not engage in harassment, discrimination, violence, fraud or misuse of the Society’s name, funds or resources.',
    bengali:
      'আমি সদস্য, স্বেচ্ছাসেবক, উপকারভোগী ও সাধারণ মানুষের প্রতি সম্মানজনক আচরণ করব। হয়রানি, বৈষম্য, সহিংসতা, প্রতারণা কিংবা সংঘের নাম, তহবিল বা সম্পদের অপব্যবহার আমি করব না।',
  },
  {
    id: 7,
    title: '7. Funds, land and assets / তহবিল, জমি ও সম্পদ',
    english:
      'I understand that all land, buildings, funds and other assets belong to the Society in its registered name. I will protect them, will not use them for private benefit without proper approval, will not claim personal ownership over them, and will report any loss, damage or encroachment to the Executive Committee.',
    bengali:
      'আমি জানি, সমস্ত জমি, ভবন, তহবিল ও অন্যান্য সম্পদ সংঘের নিবন্ধিত নামে সংঘেরই মালিকানাধীন। আমি সেগুলি রক্ষা করব, যথাযথ অনুমোদন ছাড়া ব্যক্তিগত সুবিধার জন্য ব্যবহার করব না, সেগুলির উপর ব্যক্তিগত মালিকানা দাবি করব না এবং কোনো ক্ষতি, নষ্ট হওয়া বা দখলের চেষ্টা হলে কার্যকরী সমিতিকে জানাব।',
  },
  {
    id: 8,
    title: '8. Conflict of interest and confidentiality / স্বার্থের সংঘাত ও গোপনীয়তা',
    english:
      'I will disclose any personal interest that conflicts with the Society’s interest before taking part in a decision, and I will keep confidential any private information of the Society or its members that I learn through membership.',
    bengali:
      'সংঘের স্বার্থের সঙ্গে সংঘাত হয় এমন কোনো ব্যক্তিগত স্বার্থ থাকলে কোনো সিদ্ধান্তে অংশ নেওয়ার আগে আমি তা জানাব এবং সদস্যপদের সূত্রে সংঘ বা সদস্যদের যে গোপনীয় তথ্য জানব তা গোপন রাখব।',
  },
  {
    id: 9,
    title: '9. Personal information / ব্যক্তিগত তথ্য',
    english:
      'I consent to the Society recording my name, address, contact details and subscription status in its membership register, and using them only for legitimate Society purposes such as notices, elections and accounts. The Society will share them with others only where required by law.',
    bengali:
      'সংঘ আমার নাম, ঠিকানা, যোগাযোগের তথ্য ও চাঁদার অবস্থা সদস্য-তালিকায় নথিভুক্ত করবে এবং শুধুমাত্র বিজ্ঞপ্তি, নির্বাচন ও হিসাবের মতো সংঘের বৈধ প্রয়োজনে ব্যবহার করবে — এতে আমি সম্মতি দিচ্ছি। আইনে বাধ্যতামূলক না হলে সংঘ এই তথ্য অন্য কাউকে দেবে না।',
  },
  {
    id: 10,
    title: '10. Photographs and public communication / ছবি ও জনসংযোগ',
    english:
      'I agree that photographs or videos taken at Society events may be used on the Society’s website, social media and reports for Society purposes. I may ask in writing that my image not be used in future. I will not speak or post on behalf of the Society unless authorised.',
    bengali:
      'সংঘের অনুষ্ঠানে তোলা ছবি বা ভিডিও সংঘের ওয়েবসাইট, সামাজিক মাধ্যম ও প্রতিবেদনে সংঘের কাজে ব্যবহার করা যেতে পারে — আমি এতে সম্মত। ভবিষ্যতে আমার ছবি ব্যবহার না করার জন্য আমি লিখিতভাবে অনুরোধ করতে পারি। অনুমোদন ছাড়া আমি সংঘের পক্ষে কিছু বলব বা পোস্ট করব না।',
  },
  {
    id: 11,
    title: '11. Discipline, suspension and termination / শৃঙ্খলা, স্থগিতকরণ ও সদস্যপদ বাতিল',
    english:
      'I understand that my membership may be suspended or terminated for persistent non-payment, serious misconduct, fraud, misuse of funds or property, or conduct materially harmful to the Society. Before such a decision I will normally be given written notice and a reasonable opportunity to respond, and I may appeal to the General Body within 30 days of the decision.',
    bengali:
      'আমি জানি, দীর্ঘদিন চাঁদা না দিলে, গুরুতর অসদাচরণ, প্রতারণা, তহবিল বা সম্পত্তির অপব্যবহার করলে, কিংবা সংঘের উল্লেখযোগ্য ক্ষতি হয় এমন আচরণ করলে আমার সদস্যপদ স্থগিত বা বাতিল হতে পারে। এমন সিদ্ধান্তের আগে সাধারণত আমাকে লিখিত নোটিস ও জবাব দেওয়ার যুক্তিসঙ্গত সুযোগ দেওয়া হবে এবং সিদ্ধান্তের ৩০ দিনের মধ্যে আমি সাধারণ সভায় আপিল করতে পারব।',
  },
  {
    id: 12,
    title: '12. Resignation / পদত্যাগ',
    english:
      'I may resign by written notice to the General Secretary. Resignation does not cancel any dues I owe, and I will return any Society property, documents or access credentials in my possession.',
    bengali:
      'আমি সাধারণ সম্পাদককে লিখিত নোটিস দিয়ে পদত্যাগ করতে পারি। পদত্যাগে আমার বকেয়া দায় বাতিল হয় না এবং আমার কাছে সংঘের কোনো সম্পত্তি, নথি বা প্রবেশাধিকারের তথ্য (অ্যাক্সেস) থাকলে আমি তা ফেরত দেব।',
  },
  {
    id: 13,
    title: '13. Changes to the rules / নিয়মাবলির পরিবর্তন',
    english:
      'I understand that the Constitution, rules and fees may be changed by valid decisions of the General Body, completed in accordance with applicable law and registration requirements, and I agree to be bound by such valid changes.',
    bengali:
      'আমি জানি, সাধারণ সভার বৈধ সিদ্ধান্তের মাধ্যমে, প্রযোজ্য আইন ও নিবন্ধনের নিয়ম মেনে, সংবিধান, নিয়মাবলি ও ফি পরিবর্তন হতে পারে এবং এমন বৈধ পরিবর্তন আমি মেনে চলব।',
  },
  {
    id: 14,
    title: '14. Complaints and disputes / অভিযোগ ও বিরোধ',
    english:
      'I will first raise any complaint or dispute with the Society through the procedure in the Constitution and try to resolve it internally before approaching any outside authority. This does not affect my legal rights.',
    bengali:
      'কোনো অভিযোগ বা বিরোধ থাকলে আমি প্রথমে সংবিধানে নির্ধারিত পদ্ধতিতে সংঘের কাছে জানাব এবং বাইরের কোনো কর্তৃপক্ষের কাছে যাওয়ার আগে ভেতরে মীমাংসার চেষ্টা করব। এতে আমার আইনগত অধিকার ক্ষুণ্ণ হবে না।',
  },
  {
    id: 15,
    title: '15. Non-profit character; no personal share / অলাভজনক চরিত্র; ব্যক্তিগত অংশ নেই',
    english:
      'I understand that the Society is a non-profit organisation. Membership gives me no personal share in its property, funds or surplus, and on dissolution its assets will be dealt with only as provided in the Constitution and applicable law.',
    bengali:
      'আমি জানি, সংঘ একটি অলাভজনক প্রতিষ্ঠান। সদস্যপদের ফলে সংঘের সম্পত্তি, তহবিল বা উদ্বৃত্তে আমার কোনো ব্যক্তিগত অংশ জন্মায় না এবং সংঘ বিলুপ্ত হলে তার সম্পদ কেবল সংবিধান ও প্রযোজ্য আইন অনুযায়ী নিষ্পত্তি করা হবে।',
  },
  {
    id: 16,
    title: '16. Activities and safety / কার্যক্রম ও নিরাপত্তা',
    english:
      'I will take part in the Society’s sports, cultural and other activities voluntarily, and I will follow the safety rules and reasonable instructions of the organisers.',
    bengali:
      'সংঘের ক্রীড়া, সাংস্কৃতিক ও অন্যান্য কার্যক্রমে আমি স্বেচ্ছায় অংশ নেব এবং আয়োজকদের নিরাপত্তা-নিয়ম ও যুক্তিসঙ্গত নির্দেশ মানব।',
  },
];

export const MEMBERSHIP_DECLARATION = {
  english:
    'Declaration: I have ticked every box above after reading (or having read out) these terms in the language I understand. I apply for membership of Khejurda Palliunnayayan Narayan Sangha (KPNS) and agree to be bound by them.',
  bengali:
    'ঘোষণা: আমি আমার বোধগম্য ভাষায় এই শর্তগুলি পড়ে (বা পড়িয়ে শুনে) উপরের প্রতিটি ঘরে টিক দিয়েছি। আমি খেজুরদা পল্লীউন্নয়ন নারায়ণ সংঘের সদস্যপদের জন্য আবেদন করছি এবং এই শর্তগুলি মেনে চলতে সম্মত।',
};
