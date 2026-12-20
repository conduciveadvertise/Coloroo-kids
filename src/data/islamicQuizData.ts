export interface IslamicQuestion {
  id: number;
  question: string;
  answer: string;
  options: string[];
  emoji: string;
}

export interface IslamicRound {
  id: number;
  title: string;
  subtitle: string;
  color: string;
  badgeColor: string;
  icon: string;
  questions: IslamicQuestion[];
}

export const ISLAMIC_QUIZ_ROUNDS: IslamicRound[] = [
  {
    id: 1,
    title: 'Round 1: Basic Knowledge',
    subtitle: 'Allah, Islam & Holy Quran',
    color: 'from-emerald-500 to-teal-600',
    badgeColor: 'bg-emerald-100 text-emerald-800',
    icon: '🕋',
    questions: [
      { id: 1, question: 'Who is our Creator?', answer: 'Allah', options: ['Allah', 'Angels', 'Humans'], emoji: '✨' },
      { id: 2, question: 'What is our religion?', answer: 'Islam', options: ['Islam', 'Arabic', 'Salam'], emoji: '☪️' },
      { id: 3, question: 'Who is our Prophet?', answer: 'Prophet Muhammad (PBUH)', options: ['Prophet Muhammad (PBUH)', 'Prophet Musa (A.S.)', 'Prophet Isa (A.S.)'], emoji: '🕌' },
      { id: 4, question: 'What is our holy book?', answer: 'Holy Quran', options: ['Holy Quran', 'Story Book', 'History Book'], emoji: '📖' },
      { id: 5, question: 'Where is the house of Allah?', answer: 'In Makkah (Kaaba)', options: ['In Makkah (Kaaba)', 'In Madinah', 'In Jerusalem'], emoji: '🕋' },
    ],
  },
  {
    id: 2,
    title: 'Round 2: Prophets',
    subtitle: 'Stories of Prophets (A.S.)',
    color: 'from-purple-500 to-indigo-600',
    badgeColor: 'bg-purple-100 text-purple-800',
    icon: '🌙',
    questions: [
      { id: 6, question: 'Who was the first Prophet?', answer: 'Prophet Adam (A.S.)', options: ['Prophet Adam (A.S.)', 'Prophet Nuh (A.S.)', 'Prophet Musa (A.S.)'], emoji: '🌍' },
      { id: 7, question: 'Who built the big Ark?', answer: 'Prophet Nuh (A.S.)', options: ['Prophet Nuh (A.S.)', 'Prophet Yunus (A.S.)', 'Prophet Ibrahim (A.S.)'], emoji: '🚢' },
      { id: 8, question: 'Who was thrown into fire but Allah saved him?', answer: 'Prophet Ibrahim (A.S.)', options: ['Prophet Ibrahim (A.S.)', 'Prophet Musa (A.S.)', 'Prophet Adam (A.S.)'], emoji: '🔥' },
      { id: 9, question: 'Who was swallowed by a big fish?', answer: 'Prophet Yunus (A.S.)', options: ['Prophet Yunus (A.S.)', 'Prophet Nuh (A.S.)', 'Prophet Isa (A.S.)'], emoji: '🐋' },
      { id: 10, question: 'Who spoke to Allah on Mount Tur?', answer: 'Prophet Musa (A.S.)', options: ['Prophet Musa (A.S.)', 'Prophet Ibrahim (A.S.)', 'Prophet Yusuf (A.S.)'], emoji: '⛰️' },
    ],
  },
  {
    id: 3,
    title: 'Round 3: Quran & Salah',
    subtitle: 'Surahs, Prayers & Kalima',
    color: 'from-sky-500 to-blue-600',
    badgeColor: 'bg-sky-100 text-sky-800',
    icon: '🤲',
    questions: [
      { id: 11, question: 'How many Surahs are in the Quran?', answer: '114 Surahs', options: ['114 Surahs', '30 Surahs', '99 Surahs'], emoji: '📚' },
      { id: 12, question: 'What is the first Surah of the Quran?', answer: 'Surah Al-Fatiha', options: ['Surah Al-Fatiha', 'Surah Al-Ikhlas', 'Surah An-Nas'], emoji: '🌟' },
      { id: 13, question: 'How many times do we pray daily?', answer: 'Five times', options: ['Five times', 'Three times', 'Two times'], emoji: '🕌' },
      { id: 14, question: 'Which is the first prayer of the day?', answer: 'Fajr Prayer', options: ['Fajr Prayer', 'Asr Prayer', 'Isha Prayer'], emoji: '🌅' },
      { id: 15, question: 'What is the second Kalima called?', answer: 'Kalima Shahadat', options: ['Kalima Shahadat', 'Kalima Tayyibah', 'Kalima Tamjeed'], emoji: '☝️' },
    ],
  },
  {
    id: 4,
    title: 'Round 4: Islamic History',
    subtitle: 'Seerah & First Caliph',
    color: 'from-amber-500 to-orange-600',
    badgeColor: 'bg-amber-100 text-amber-800',
    icon: '🏛️',
    questions: [
      { id: 16, question: 'In which city was Prophet Muhammad born?', answer: 'Makkah', options: ['Makkah', 'Madinah', 'Taif'], emoji: '🏙️' },
      { id: 17, question: 'In which city did Prophet Muhammad migrate to?', answer: 'Madinah', options: ['Madinah', 'Makkah', 'Jeddah'], emoji: '🌴' },
      { id: 18, question: "What is the name of Prophet Muhammad's mother?", answer: 'Amina', options: ['Amina', 'Khadija', 'Fatima'], emoji: '💐' },
      { id: 19, question: "What is the name of Prophet Muhammad's father?", answer: 'Abdullah', options: ['Abdullah', 'Abu Talib', 'Hamza'], emoji: '⭐' },
      { id: 20, question: 'Who was the first Caliph of Islam?', answer: 'Hazrat Abu Bakr Siddique (R.A.)', options: ['Hazrat Abu Bakr Siddique (R.A.)', 'Hazrat Umar (R.A.)', 'Hazrat Ali (R.A.)'], emoji: '👑' },
    ],
  },
  {
    id: 5,
    title: 'Round 5: Islamic Manners',
    subtitle: 'Good Habits & Duas',
    color: 'from-green-500 to-emerald-600',
    badgeColor: 'bg-green-100 text-green-800',
    icon: '🤝',
    questions: [
      { id: 21, question: 'What do we say before eating?', answer: 'Bismillah', options: ['Bismillah', 'Alhamdulillah', 'SubhanAllah'], emoji: '🍽️' },
      { id: 22, question: 'What do we say after eating?', answer: 'Alhamdulillah', options: ['Alhamdulillah', 'Bismillah', 'MashaAllah'], emoji: '😋' },
      { id: 23, question: 'What is the Islamic greeting?', answer: 'Assalamu Alaikum', options: ['Assalamu Alaikum', 'JazakAllah Khair', 'Fi Amanillah'], emoji: '👋' },
      { id: 24, question: 'What do we say when someone sneezes?', answer: 'Yarhamukallah', options: ['Yarhamukallah', 'Alhamdulillah', 'SubhanAllah'], emoji: '🤧' },
      { id: 25, question: 'What do we say when someone helps us?', answer: 'JazakAllah Khair', options: ['JazakAllah Khair', 'Bismillah', 'Astaghfirullah'], emoji: '💝' },
    ],
  },
  {
    id: 6,
    title: 'Round 6: Fasting & Festivals',
    subtitle: 'Ramadan, Eid & Zamzam',
    color: 'from-rose-500 to-pink-600',
    badgeColor: 'bg-rose-100 text-rose-800',
    icon: '🌙',
    questions: [
      { id: 26, question: 'In which month do Muslims fast?', answer: 'Ramadan', options: ['Ramadan', 'Muharram', 'Safar'], emoji: '🌙' },
      { id: 27, question: 'What is the meal before fasting called?', answer: 'Sehri', options: ['Sehri', 'Iftar', 'Walima'], emoji: '🌄' },
      { id: 28, question: 'What is the meal to break fast called?', answer: 'Iftar', options: ['Iftar', 'Sehri', 'Sadaqah'], emoji: '🌴' },
      { id: 29, question: 'What is the festival after Ramadan called?', answer: 'Eid-ul-Fitr', options: ['Eid-ul-Fitr', 'Eid-ul-Adha', 'Jummah'], emoji: '🎉' },
      { id: 30, question: 'What is the name of the well near Kaaba?', answer: 'Zamzam', options: ['Zamzam', 'Kauthar', 'Salsabil'], emoji: '💧' },
    ],
  },
];
