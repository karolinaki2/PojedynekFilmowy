export type GameProps = {
  names: [string, string];
  onDone: (p1: number, p2: number) => void;
};

export type GameKey = "airhockey" | "reflex" | "taprace" | "quiz";

export const GAME_INFO: Record<GameKey, { title: string; rules: string; icon: string }> = {
  airhockey: {
    title: "Cymbergaj",
    rules: "Przesuwaj palcem swoją paletkę i wbij krążek do bramki rywala. Do 5 goli albo 60 sekund.",
    icon: "disc",
  },
  reflex: {
    title: "Refleks",
    rules: "Czekaj na zielony ekran i stuknij szybciej niż rywal. Za wczesne stuknięcie oddaje rundę! 3 rundy.",
    icon: "flash",
  },
  taprace: {
    title: "Wyścig tapania",
    rules: "Masz 8 sekund. Stukaj w swoją połowę ekranu tak szybko, jak potrafisz!",
    icon: "hand-left",
  },
  quiz: {
    title: "Quiz filmowy",
    rules: "5 pytań o filmy. Poprawna odpowiedź to 100 pkt, a im szybciej, tym większa premia.",
    icon: "help-circle",
  },
};

export const GAME_ORDER: GameKey[] = ["airhockey", "reflex", "taprace", "quiz"];
