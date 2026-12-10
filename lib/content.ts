// Усі тексти сторінки — тут. Редагуйте вільно.
export type ProgramIconName = "theater" | "gift" | "craft" | "cooking" | "games" | "story";
export type ProgramItem = { icon: ProgramIconName; title: string; text: string };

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
  date: "28 грудня о 13:00",
  place: "м. Дрогобич, вул. Богдана Лепкого, 29",
  age: "Від 7 до 14 років",
  phone: "", // не використовується на сторінці зараз
  telegram: "https://t.me/friendship_island_bot",
  instagram: "https://www.instagram.com/ostrivdruzhby",
  instagramHandle: "@ostrivdruzhby",
  parentsInvite: "Чекаємо вас на різдвяну виставу о 17:30. Проведіть цей святковий вечір разом із дітьми — будемо раді бачити вас!",
  about: [
    "Запрошуємо дітей і підлітків віком від 7 до 14 років провести разом особливий різдвяний день у теплій, дружній та святковій атмосфері.",
    "На учасників чекають цікаві активності, творчість, ігри та можливість ближче познайомитися з історією народження Ісуса Христа і справжнім змістом Різдва.",
  ],
  program: [
    { icon: "theater", title: "Різдвяна вистава", text: "" },
    { icon: "gift", title: "Святкові подарунки", text: "" },
    { icon: "craft", title: "Творчі активності", text: "" },
    { icon: "cooking", title: "Кулінарія", text: "" },
    { icon: "games", title: "Ігри та розваги", text: "" },
    { icon: "story", title: "Історія Різдва", text: "" },
  ],
};
