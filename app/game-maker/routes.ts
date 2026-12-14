/** Where the game maker lives and where it hands sets off to. The public page
 *  and the teacher app (/app) render the same component; inside the app every
 *  link stays under /app so the teacher never drops out of the shell. */
export type GameMakerRoutes = {
  /** The game maker itself (home, editor and play views hang off its query string). */
  home: string;
  randomQuestion: string;
  mysteryBoard: string;
};

export const PUBLIC_ROUTES: GameMakerRoutes = {
  home: "/game-maker",
  randomQuestion: "/random-question",
  mysteryBoard: "/mystery-board",
};

export const APP_ROUTES: GameMakerRoutes = {
  home: "/app/game-maker",
  randomQuestion: "/app/questions",
  mysteryBoard: "/app/mystery",
};
