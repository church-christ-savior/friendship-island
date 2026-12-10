// Усі тексти сторінки — тут. Редагуйте вільно.
export type ProgramItem = { icon: string; title: string; text: string };

export type Content = {
  name: string;
  title: string;
  lead: string;
  date: string;
  place: string;
  age: string;
  phone: string;
  telegram: string;
  instagram: string;
  instagramHandle: string;
  about: string[];
  parentsInvite: string;
  program: ProgramItem[];
};

export const content: Content = {
  name: "Острів Дружби",
  title: "Різдвяна зустріч",
  lead: "Для дітей і підлітків віком 7–14 років",
  date: "28 грудня на 13:00",
  place: "м. Дрогобич, вул. Богдана Лепкого, 29",
  age: "Від 7 до 14 років",
  phone: "", // не використовується на сторінці зараз
  telegram: "https://t.me/friendship_island_bot",
  instagram: "https://www.instagram.com/ostrivdruzhby",
  instagramHandle: "@ostrivdruzhby",
  parentsInvite: "Запрошуємо батьків! Чекаємо вас на різдвяну виставу о 17:30.",
  about: [
    "Запрошуємо дітей і підлітків віком від 7 до 14 років провести разом особливий різдвяний день у теплій, дружній та святковій атмосфері.",
    "На дітей чекають цікаві активності, творчість, ігри та можливість ближче познайомитися з історією народження Ісуса Христа і справжнім змістом Різдва.",
  ],
  program: [
    { icon: "🎭", title: "Різдвяна вистава", text: "Цікава вистава, яку діти зможуть переглянути." },
    { icon: "🎁", title: "Святкові подарунки", text: "На кожну дитину чекає різдвяний подарунок." },
    { icon: "🧵", title: "Творчі активності", text: "Малюємо, майструємо та створюємо святкові вироби." },
    { icon: "🍪", title: "Кулінарія", text: "Разом готуємо різдвяні смаколики." },
    { icon: "🎲", title: "Ігри та розваги", text: "Веселі ігри та змагання у команді." },
    { icon: "✝️", title: "Історія Різдва", text: "Знайомимося з історією Різдва і його справжнім значенням." },
    { icon: "🎁", title: "Святкові подарунки", text: "На кожну дитину чекає різдвяний подарунок." },
  ],
};
