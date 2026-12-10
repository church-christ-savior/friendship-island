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
  title: "Різдвяна зустріч для дітей і підлітків",
  lead: "Святкова зустріч для дітей віком від 7 до 14 років: вистава, рукоділля, кулінарія, ігри та історія справжнього Різдва.",
  date: "28 грудня на 13:00",
  place: "м. Дрогобич, вул. Богдана Лепкого, 29",
  age: "Від 7 до 14 років",
  phone: "", // не використовується на сторінці зараз
  telegram: "https://t.me/friendship_island_bot",
  instagram: "https://www.instagram.com/ostrivdruzhby",
  instagramHandle: "@ostrivdruzhby",
  parentsInvite: "Батьків також запрошуємо на різдвяну виставу о 17:30!",
  about: [
    "Запрошуємо дітей віком від 7 до 14 років на святкову різдвяну зустріч. На них чекають тепле спілкування, цікаві ігри та знайомство з історією Різдва і його справжнім значенням.",
  ],
  program: [
    { icon: "🎭", title: "Різдвяна вистава", text: "Цікава вистава, яку діти зможуть переглянути." },
    { icon: "🧵", title: "Рукоділля", text: "Створюємо щось гарне своїми руками." },
    { icon: "🍪", title: "Кулінарія", text: "Разом готуємо різдвяні смаколики." },
    { icon: "🎲", title: "Цікаві ігри", text: "Веселі ігри та змагання у команді." },
    { icon: "✝️", title: "Історія Різдва", text: "Знайомимося з історією Різдва і його справжнім значенням." },
    { icon: "🎁", title: "Святкові подарунки", text: "На кожну дитину чекає різдвяний подарунок." },
  ],
};
