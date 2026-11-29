// Übungsdaten. Pose-Format siehe js/figure.js (resolvePose).
// Seitenansicht: Figur schaut nach rechts, Boden bei y=180. Winkel: 0 = nach unten, 90 = nach vorn/rechts, 180 = nach oben.
// Gliedmassen: [Winkel oben, Winkel unten] oder { to: [x, y], bend } (bend: KNEE beugt nach vorn, ELBOW nach hinten).
const KNEE = -1, ELBOW = 1;
const L = (de, it, en) => ({ de, it, en });
const v = (name, howto, poses, tempo, jump = false, props) => ({ name, howto, poses, tempo, jump, ...(props && { props }) });

// Grundhaltungen
const STAND = { x: 100, y: 112, torso: 180, armL: [0, 0], legL: [0, 0] };
const STAND_FRONT = { front: true, x: 100, y: 112, torso: 180, armL: [-8, -4], armR: [8, 4], legL: [-4, -4], legR: [4, 4] };

export const EXERCISES = [
  {
    id: 'pushup', group: 'upper', goals: ['fit', 'strength'],
    variants: {
      1: v(L('Wandliegestütz', 'Piegamenti al muro', 'Wall push-up'),
        L('Hände schulterbreit an die Wand, Körper gerade. Brust zur Wand senken und wieder wegdrücken.',
          'Mani al muro alla larghezza delle spalle, corpo dritto. Avvicina il petto al muro e spingi indietro.',
          'Hands on the wall shoulder-width apart, body straight. Lower your chest to the wall and push back.'),
        [{ x: 86.6, y: 117.4, torso: 157, armL: { to: [150, 95], bend: ELBOW }, legL: [337, 337] },
         { x: 99, y: 124.3, torso: 145, armL: { to: [150, 95], bend: ELBOW }, legL: [325, 325] }], 1200, false, [{ type: 'wall', x: 152 }]),
      2: v(L('Liegestütz auf den Knien', 'Piegamenti sulle ginocchia', 'Knee push-up'),
        L('Knie am Boden, Hände unter den Schultern. Körper von Knie bis Kopf gerade, Brust zum Boden senken.',
          'Ginocchia a terra, mani sotto le spalle. Corpo dritto dalle ginocchia alla testa, abbassa il petto.',
          'Knees on the floor, hands under shoulders. Body straight from knees to head, lower your chest.'),
        [{ x: 89.8, y: 159.7, torso: 126.5, armL: { to: [130, 180], bend: ELBOW }, legL: [306.5, 275] },
         { x: 95.7, y: 172.7, torso: 102.4, armL: { to: [134, 180], bend: ELBOW }, legL: [282.4, 275] }], 1100),
      3: v(L('Liegestütz', 'Piegamenti', 'Push-up'),
        L('Hände unter den Schultern, Körper wie ein Brett. Brust fast bis zum Boden senken und kräftig hochdrücken.',
          'Mani sotto le spalle, corpo rigido come una tavola. Scendi quasi a terra e spingi su con forza.',
          'Hands under shoulders, body like a plank. Lower your chest almost to the floor and push up hard.'),
        [{ x: 85, y: 151, torso: 115, armL: { to: [130, 180], bend: ELBOW }, legL: { to: [23, 180], bend: KNEE } },
         { x: 91, y: 171, torso: 97, armL: { to: [134, 180], bend: ELBOW }, legL: { to: [23, 180], bend: KNEE } }], 1000),
    },
  },
  {
    id: 'squat', group: 'legs', goals: ['fit', 'strength', 'gentle'],
    variants: {
      1: v(L('Aufstehen vom Stuhl', 'Alzarsi dalla sedia', 'Chair stand'),
        L('Vor einen Stuhl stellen. Langsam hinsetzen, ohne dich fallen zu lassen, und ohne Hände wieder aufstehen.',
          'In piedi davanti a una sedia. Siediti lentamente senza lasciarti cadere e rialzati senza usare le mani.',
          'Stand in front of a chair. Sit down slowly without dropping and stand up again without using your hands.'),
        [STAND_ARMS_FWD(), { x: 74, y: 140, torso: 150, armL: [90, 90], legL: { to: [104, 180], bend: KNEE } }], 1600, false, [{ type: 'chair', x: 50, w: 34, h: 40 }]),
      2: v(L('Kniebeuge', 'Squat', 'Squat'),
        L('Füsse hüftbreit. Gesäss nach hinten unten schieben, als ob du dich setzt. Knie zeigen über die Zehen, Rücken gerade.',
          'Piedi alla larghezza dei fianchi. Spingi il bacino indietro e in basso, come per sederti. Ginocchia sopra le punte, schiena dritta.',
          'Feet hip-width apart. Push your hips back and down as if sitting. Knees over toes, back straight.'),
        [STAND, { x: 80, y: 140, torso: 145, armL: [90, 90], legL: { to: [104, 180], bend: KNEE } }], 1200),
      3: v(L('Kniebeuge langsam', 'Squat lento', 'Slow squat'),
        L('Wie die Kniebeuge, aber 3 Sekunden runter, kurz halten und zügig hoch. Tief gehen.',
          'Come lo squat, ma 3 secondi per scendere, breve pausa e risali deciso. Scendi in profondità.',
          'Like the squat, but 3 seconds down, short hold, then up briskly. Go deep.'),
        [STAND, { x: 78, y: 146, torso: 142, armL: [90, 90], legL: { to: [104, 180], bend: KNEE } }], 2000),
    },
  },
  {
    id: 'plank', group: 'core', goals: ['fit', 'strength', 'gentle'],
    variants: {
      1: v(L('Unterarmstütz auf den Knien', 'Plank sulle ginocchia', 'Knee plank'),
        L('Unterarme und Knie am Boden, Ellbogen unter den Schultern. Bauch anspannen und den Rücken gerade halten.',
          'Avambracci e ginocchia a terra, gomiti sotto le spalle. Contrai l’addome e tieni la schiena dritta.',
          'Forearms and knees on the floor, elbows under shoulders. Brace your belly and keep your back straight.'),
        [{ x: 97.3, y: 169.5, torso: 108, armL: [0, 90], legL: [288, 270] },
         { x: 97.3, y: 167.5, torso: 109, armL: [0, 90], legL: [288, 270] }], 1800),
      2: v(L('Unterarmstütz', 'Plank', 'Plank'),
        L('Auf Unterarme und Zehen stützen, Körper wie ein Brett. Gesäss nicht hochstrecken, ruhig weiteratmen.',
          'Appoggiati su avambracci e punte dei piedi, corpo rigido. Non alzare il bacino, respira con calma.',
          'Rest on forearms and toes, body like a board. Don’t lift your hips, keep breathing calmly.'),
        [{ x: 91.4, y: 165, torso: 102.7, armL: [0, 90], legL: { to: [25, 180], bend: KNEE } },
         { x: 91.4, y: 163, torso: 103.5, armL: [0, 90], legL: { to: [25, 180], bend: KNEE } }], 1800),
      3: v(L('Unterarmstütz mit Beinheben', 'Plank con gamba alzata', 'Plank with leg lift'),
        L('Im Unterarmstütz abwechselnd ein gestrecktes Bein anheben. Becken bleibt ruhig.',
          'In plank, alza alternativamente una gamba tesa. Il bacino resta fermo.',
          'In a plank, lift one straight leg at a time. Keep your hips still.'),
        [{ x: 91.4, y: 165, torso: 102.7, armL: [0, 90], legL: { to: [25, 180], bend: KNEE }, legR: { to: [25, 180], bend: KNEE } },
         { x: 91.4, y: 165, torso: 102.7, armL: [0, 90], legL: { to: [25, 180], bend: KNEE }, legR: [282, 282] }], 1200),
    },
  },
  {
    id: 'jumpingjack', group: 'full', goals: ['fit', 'endurance'],
    variants: {
      1: v(L('Seitschritt mit Armen', 'Passo laterale con braccia', 'Step jack'),
        L('Abwechselnd einen Fuss zur Seite setzen und dabei die Arme über den Kopf heben. Ohne zu springen.',
          'Porta un piede di lato alternando e alza le braccia sopra la testa. Senza saltare.',
          'Step one foot out to the side, alternating, while raising your arms overhead. No jumping.'),
        [STAND_FRONT, { front: true, x: 100, y: 112, torso: 180, armL: [-150, -165], armR: [150, 165], legL: [-4, -4], legR: { to: [132, 180], bend: -1 } }], 900),
      2: v(L('Hampelmann', 'Jumping jack', 'Jumping jack'),
        L('Aus dem Stand in die Grätsche springen und gleichzeitig die Arme über dem Kopf zusammenführen. Zurückspringen.',
          'Salta divaricando le gambe e porta le braccia sopra la testa. Torna saltando alla posizione iniziale.',
          'Jump your feet apart while bringing your arms together overhead. Jump back.'),
        [STAND_FRONT, { front: true, x: 100, y: 118.4, torso: 180, armL: [-150, -165], armR: [150, 165], legL: [-25, -25], legR: [25, 25] }], 500, true),
      3: v(L('Hampelmann mit Kniebeuge', 'Jumping jack con squat', 'Squat jack'),
        L('In eine breite Kniebeuge springen, Hände vor der Brust. Wieder zusammenspringen und strecken.',
          'Salta in uno squat largo, mani davanti al petto. Torna saltando a piedi uniti e distenditi.',
          'Jump into a wide squat, hands in front of your chest. Jump back together and stand tall.'),
        [STAND_FRONT, { front: true, x: 100, y: 130, torso: 180, armL: [-150, 60], armR: [150, -60], legL: { to: [66, 180], bend: 1 }, legR: { to: [134, 180], bend: -1 } }], 650, true),
    },
  },
];

function STAND_ARMS_FWD() { return { ...STAND, armL: [90, 90] }; }
