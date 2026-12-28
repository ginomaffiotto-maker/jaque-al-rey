// Contenido: rivales, lecciones y aperturas. Se puede editar sin tocar el juego.
const RIVALES = [ // a y k: ejército y pieza que le hacen de retrato
  { id: 'pepe', n: 'Pepe Peón', elo: 250, p: 1, a: 'medievales', k: 1, d: 'Recién llegó al tablero y todo lo asombra. Sueña con coronar.' },
  { id: 'lola', n: 'Lola Llama', elo: 450, p: 2, a: 'incas', k: 2, d: 'Bajó de los Andes con su bufanda. Charlatana y distraída.' },
  { id: 'olaf', n: 'Olaf el Vikingo', elo: 650, p: 6, a: 'vikingos', k: 6, d: 'Grandote y bueno. Su barco siempre hace agua.' },
  { id: 'martina', n: 'Martina la Gaucha', elo: 850, p: 5, a: 'gauchos', k: 5, d: 'Mate, refranes y mucha picardía de campo.' },
  { id: 'bruno', n: 'Bruno Alfil', elo: 1050, p: 3, a: 'medievales', k: 3, d: 'Detective del tablero. Sospecha de todas las diagonales.' },
  { id: 'cleo', n: 'Cleo de Egipto', elo: 1300, p: 5, a: 'egipcios', k: 5, d: 'Reina del Nilo. Juega elegante y habla en acertijos.' },
  { id: 'kenji', n: 'Kenji el Samurái', elo: 1550, p: 6, a: 'samurais', k: 6, d: 'Pocas palabras, mucha calma y jugadas filosas.' },
  { id: 'aurora', n: 'Dama Aurora', elo: 1800, p: 5, a: 'medievales', k: 5, d: 'Ve constelaciones en el tablero y casi nunca se equivoca.' },
  { id: 'magno', n: 'Rey Magno', elo: 2000, p: 6, a: 'medievales', k: 6, d: 'El más fuerte del reino, aunque siempre pierde la corona.' },
];
const ANTES = ['Boris Spassky', 'Mijaíl Tal', 'Judit Polgár', 'Anatoli Kárpov', 'Bobby Fischer', 'Viswanathan Anand', 'Fabiano Caruana', 'Garry Kasparov', 'Magnus Carlsen']; // nombres viejos de esos nueve bots
const VARIANTES = [
  { id: 'clasico', en: 'Classic', n: 'Clásico', d: 'El ajedrez de siempre.' },
  { id: 'peones', en: 'Pawn war', n: 'Guerra de peones', d: 'Solo reyes y peones. Ideal para empezar: el que corona, manda.', fen: '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1' },
  { id: 'colina', en: 'King of the hill', n: 'Rey de la colina', d: 'También ganás si tu rey llega a una de las 4 casillas del centro.' },
  { id: 'jaques', en: 'Three-check', n: 'Tres jaques', d: 'También gana el que da tres jaques primero.' },
  { id: '960', en: 'Chess960', n: 'Ajedrez 960', d: 'La primera fila sale sorteada. Acá se juega sin enroque.' },
  { id: 'ventaja', en: 'Queen odds', n: 'Con ventaja', d: 'Las negras empiezan sin dama. Para emparejar con alguien más fuerte.', fen: 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' },
];
// meta: 'estrellas' | 'comer' (todas) | 'coronar' | 'jaque' | 'mate' | 'legal' | 'enroque' | 'paso' | casillas a las que hay que ir
const LECCIONES = [
  { g: 'Las piezas', n: 'La torre', en: 'The rook', p: 4, pasos: [
    { t: 'La torre va derecho: adelante, atrás o al costado, todo lo que quiera. Juntá las estrellas.', f: '8/8/8/8/8/8/8/R7', m: 'estrellas', e: ['a6', 'f6'] },
    { t: 'No puede saltar por encima de otras piezas. Buscá el camino.', f: '8/8/2P5/8/8/2R2P2/8/8', m: 'estrellas', e: ['c5', 'h5', 'h1'] },
    { t: 'Para comer, caé en la casilla de la pieza rival. Comelas todas.', f: '8/1p6/8/8/4p3/8/1R6/8', m: 'comer' }] },
  { g: 'Las piezas', n: 'El alfil', en: 'The bishop', p: 3, pasos: [
    { t: 'El alfil va siempre en diagonal.', f: '8/8/8/8/8/8/8/2B5', m: 'estrellas', e: ['h6', 'f8'] },
    { t: 'Tenés dos: uno vive en las casillas claras y el otro en las oscuras. Nunca cambian de color.', f: '8/8/8/8/8/8/8/2B2B2', m: 'estrellas', e: ['a3', 'f8', 'a6', 'e8'] },
    { t: 'Ahora comé todos los peones con un solo alfil.', f: '8/6p1/8/8/1p6/8/8/2B5', m: 'comer' }] },
  { g: 'Las piezas', n: 'La dama', en: 'The queen', p: 5, pasos: [
    { t: 'La dama es la más poderosa: se mueve como torre y como alfil.', f: '8/8/8/8/8/8/8/3Q4', m: 'estrellas', e: ['d7', 'h3', 'a3'] },
    { t: 'Comé todo. Probá alternar derecho y diagonal.', f: '8/p2p2p1/1n6/8/3Q4/8/8/8', m: 'comer' }] },
  { g: 'Las piezas', n: 'El rey', en: 'The king', p: 6, pasos: [
    { t: 'El rey se mueve de a un pasito, para cualquier lado.', f: '8/8/8/8/8/8/8/4K3', m: 'estrellas', e: ['e3', 'f4'] },
    { t: 'El rey nunca puede pararse en una casilla atacada. La torre negra vigila toda la columna d.', f: '3r4/8/8/8/8/8/8/2K5', m: 'estrellas', e: ['c4'], r: ['Recordá', ['Se mueve una sola casilla por vez.', 'Puede comer, si la pieza no está defendida.', 'Los dos reyes nunca pueden quedar pegados.']] }] },
  { g: 'Las piezas', n: 'El caballo', en: 'The knight', p: 2, pasos: [
    { t: 'El caballo salta en L: dos casillas derecho y una al costado.', f: '8/8/8/8/8/8/8/1N6', m: 'estrellas', e: ['c3', 'd5'] },
    { t: 'Es el único que salta por encima de las demás piezas.', f: '8/8/8/8/8/8/PPPPPPPP/1N4N1', m: 'estrellas', e: ['c3', 'f3', 'e5'] },
    { t: 'Comé los tres peones a puro salto.', f: '8/6p1/4p3/7p/3N4/8/8/8', m: 'comer' }] },
  { g: 'Las piezas', n: 'El peón', en: 'The pawn', p: 1, pasos: [
    { t: 'El peón avanza de a una casilla. Solo en su primera jugada puede avanzar dos.', f: '8/8/8/8/8/8/4P3/8', m: 'estrellas', e: ['e4', 'e5'], r: ['Recordá', ['Nunca va para atrás.', 'No puede saltar piezas, tampoco al avanzar dos.', 'Avanza derecho y come en diagonal.']] },
    { t: 'El peón blanco tiene un peón negro justo adelante. ¿Puede avanzar?', f: '4k3/8/8/8/4p3/4P3/8/4K3 w - -', m: 'sino', si: 0, x: 'No puede: si hay una pieza adelante, queda trabado. Tampoco la puede comer de frente.', fl: [] },
    { t: 'Ojo: avanza derecho, pero come en diagonal.', f: '8/8/8/5p2/4p3/3P4/8/8', m: 'comer' },
    { t: 'Si llega al otro lado, se convierte en otra pieza. Eso es coronar. Llevalo hasta el final.', f: '8/8/2P5/8/8/8/8/8', m: 'coronar', r: ['Al coronar', ['Elegís dama, torre, alfil o caballo. Casi siempre conviene la dama.', 'Puede ser otra dama aunque todavía tengas la tuya.', 'No puede seguir siendo peón ni ser rey.']] }] },
  { g: 'Las reglas', n: 'Cuánto vale cada pieza', en: 'Piece values', p: 5, pasos: [
    { t: 'Peón 1, caballo 3, alfil 3, torre 5, dama 9. Tu torre puede comer dos cosas: elegí la que más vale.', f: '8/3q4/8/8/p2R4/8/8/8', m: ['d7'] },
    { t: 'Fijate si está defendida. Comé la pieza que nadie protege.', f: '8/8/4p3/3p3n/8/8/8/3Q4', m: ['h5'] }] },
  { g: 'Las reglas', n: 'Jaque', en: 'Check', p: 4, pasos: [
    { t: 'Jaque es atacar al rey. Dale jaque con la torre.', f: '4k3/8/8/8/8/8/8/R3K3', m: 'jaque' },
    { t: 'Ahora dale jaque con el caballo.', f: '4k3/8/8/3N4/8/8/8/4K3', m: 'jaque' }] },
  { g: 'Las reglas', n: 'Salir del jaque', en: 'Getting out of check', p: 6, pasos: [
    { t: 'Estás en jaque. Primera forma de salvarte: mover el rey.', f: '4r1k1/8/8/8/8/8/8/4K3', m: 'legal' },
    { t: 'Segunda forma: tapar. Poné una pieza entre la torre negra y tu rey.', f: '4r1k1/8/8/8/8/2B5/3P1P2/3RKR2', m: ['e5'], r: ['Ojo', ['El jaque de un caballo no se puede tapar, porque salta.', 'El de un peón tampoco: está pegado.']] },
    { t: 'Tercera forma, la mejor: comerte a la pieza que da jaque.', f: '4r1k1/8/8/1B6/8/8/3P1P2/3RKR2', m: ['e8'] }] },
  { g: 'Las reglas', n: 'Jaque mate', en: 'Checkmate', p: 5, pasos: [
    { t: 'Si el rey está en jaque y no puede salvarse, es mate y ganaste. Sus peones lo encierran: aprovechá.', f: '6k1/5ppp/8/8/8/8/8/R3K3', m: 'mate', r: ['Es mate cuando está en jaque y', ['No puede moverse a ninguna casilla segura.', 'Nadie puede tapar el ataque.', 'Nadie puede comer a la pieza que ataca.']] },
    { t: 'La dama da mate con ayuda del rey.', f: '7k/8/5K2/8/8/8/6Q1/8', m: 'mate' },
    { t: 'Dos torres en escalera. Dá mate en una.', f: '6k1/R7/8/8/8/8/8/1R4K1', m: 'mate' }] },
  { g: 'Las reglas', n: 'Ahogado', en: 'Stalemate', p: 6, pasos: [
    { t: 'Si el rival no está en jaque pero no puede mover, es empate por ahogado. Acá podés dar mate, pero si te equivocás lo ahogás.', f: 'k7/8/2K5/8/8/8/1Q6/8', m: 'mate', r: ['La diferencia', ['Mate: está en jaque y no se salva. Ganaste.', 'Ahogado: no está en jaque, pero no tiene ninguna jugada. Empate.', 'Antes de mover, buscá qué jugada le queda al rival.']] },
    { t: 'Le toca a las negras. El rey no está en jaque y no tiene adónde ir. ¿Ganaron las blancas?', f: 'k7/2Q5/8/8/8/8/8/2K5 b - -', m: 'sino', si: 0, x: 'No: es empate por ahogado. Para ganar, el rey tiene que estar en jaque.', fl: [] }] },
  { g: 'Jugadas especiales', n: 'El enroque', en: 'Castling', p: 4, pasos: [
    { t: 'El enroque pone al rey a salvo y saca la torre, todo en una jugada. Es la única vez que movés dos piezas juntas. Mové el rey dos casillas hacia la torre: ella salta sola al otro lado.', f: '4k3/8/8/8/8/8/5PPP/4K2R w K -', m: 'enroque', r: ['Se puede si', ['El rey y esa torre todavía no se movieron.', 'No hay ninguna pieza entre los dos.', 'El rey no está en jaque.', 'El rey no pasa ni termina en una casilla atacada.']] },
    { t: 'Este es el enroque largo, con la torre más lejana. El rey también se mueve dos casillas, ni una más.', f: '4k3/8/8/8/8/8/PPP5/R3K3 w Q -', m: 'enroque', r: ['Es igual que el corto', ['Las reglas son las mismas.', 'Tienen que estar vacías las tres casillas entre el rey y la torre.', 'Se enroca una sola vez en la partida.']] },
    { t: 'Mirá bien al rey. ¿Podés enrocar ahora?', f: '4r1k1/8/8/8/8/8/3P1PPP/4K2R w K -', m: 'sino', si: 0, x: 'No se puede: tu rey está en jaque. Primero salí del jaque. Si lo lográs sin mover el rey, después vas a poder enrocar.', fl: [['e8', 'e1']] },
    { t: 'Acá el rey no está en jaque. ¿Podés enrocar?', f: '5rk1/8/8/8/8/8/4P1PP/4K2R w K -', m: 'sino', si: 0, x: 'No se puede: el rey tendría que pasar por una casilla que ataca la torre negra.', fl: [['f8', 'f1']] },
    { t: '¿Y acá? Fijate dónde terminaría el rey.', f: '6rk/8/8/8/8/8/4PP1P/4K2R w K -', m: 'sino', si: 0, x: 'No se puede: el rey terminaría en una casilla atacada, y nunca puede quedar en jaque.', fl: [['g8', 'g1']] },
    { t: 'Mirá el camino entre el rey y la torre. ¿Podés enrocar?', f: '4k3/8/8/8/8/8/5PPP/4KB1R w K -', m: 'sino', si: 0, x: 'No se puede: el alfil está en el medio. Primero hay que sacarlo.', fl: [] },
    { t: 'El rey se movió antes y volvió a su casilla. ¿Puede enrocar?', f: '4k3/8/8/8/8/8/5PPP/4K2R w - -', m: 'sino', si: 0, x: 'No se puede: si el rey o esa torre ya se movieron, se pierde el enroque, aunque vuelvan a su lugar.', fl: [] },
    { t: 'El alfil negro ataca tu torre. ¿Podés enrocar?', f: '4k3/1b6/8/8/8/8/5P1P/4K2R w K -', m: 'sino', si: 1, x: '¡Sí se puede! La torre puede estar atacada. Lo que importa es que el rey no pase por peligro.', fl: [['b7', 'h1']] }] },
  { g: 'Jugadas especiales', n: 'Comer al paso', en: 'En passant', p: 1, pasos: [
    { t: 'El peón negro avanzó dos casillas de una vez y quedó justo al lado del tuyo. Quiso pasar de largo. Comelo en diagonal: tu peón va a la casilla que él se salteó.', f: '4k3/8/8/3pP3/8/8/8/4K3 w - d6', m: 'paso', c: ['d6'], r: ['Se puede si', ['Tu peón está en la quinta fila. Con negras, en la cuarta.', 'El peón rival avanzó dos casillas de una vez y quedó al lado.', 'Lo comés enseguida, en tu próxima jugada.', 'Tu rey no queda en jaque.']] },
    { t: 'Ahora jugás con negras. Es igual, pero para el otro lado. Comé al paso.', f: '4k3/8/8/8/3pP3/8/8/4K3 b - e3', m: 'paso' },
    { t: 'El peón negro avanzó una sola casilla y quedó al lado del tuyo. ¿Podés comerlo al paso?', f: '4k3/8/8/3pP3/8/8/8/4K3 w - -', m: 'sino', si: 0, x: 'No se puede: tiene que haber avanzado dos casillas de una vez.', fl: [['d6', 'd5']] },
    { t: 'El peón negro avanzó dos casillas, pero vos jugaste otra cosa. Un turno después, ¿todavía podés comerlo al paso?', f: '4k3/8/8/3pP3/8/8/8/4K3 w - -', m: 'sino', si: 0, x: 'No se puede: es solo en la jugada siguiente. Si la dejás pasar, se pierde.', fl: [['d7', 'd5']] },
    { t: 'El peón negro avanzó dos casillas y quedó al lado de tu alfil. ¿El alfil puede comerlo al paso?', f: '4k3/8/8/3pB3/8/8/8/4K3 w - d6', m: 'sino', si: 0, x: 'No se puede: al paso solo come un peón, y solo a otro peón.', fl: [] },
    { t: 'El peón negro acaba de avanzar dos casillas. Mirá tu rey: ¿podés comerlo al paso?', f: '4r1k1/8/8/3pP3/8/8/8/4K3 w - d6', m: 'sino', si: 0, x: 'No se puede: tu peón tapa el ataque de la torre. Si se corre, tu rey queda en jaque.', fl: [['e8', 'e1']] }] },
  { g: 'Trucos', n: 'La horquilla', en: 'The fork', p: 2, pasos: [
    { t: 'Una horquilla ataca dos piezas a la vez. Atacá al rey y a la torre con el caballo.', f: 'r3k3/8/8/3N4/8/8/8/4K3', m: ['c7'] },
    { t: 'Los peones también hacen horquillas.', f: '8/8/8/2n1b3/8/3P4/8/8', m: ['d4'] }] },
  { g: 'Trucos', n: 'La clavada', en: 'The pin', p: 3, pasos: [
    { t: 'Una pieza está clavada si al moverse deja a su rey en jaque. Clavá al caballo con el alfil.', f: '4k3/8/2n5/8/8/8/8/4KB2', m: ['b5'], r: ['Recordá', ['Clavada contra el rey: tiene prohibido salir de esa línea.', 'Clavada contra la dama: puede moverse, pero pierde la dama.']] }] },
  { g: 'Trucos', n: 'El pincho', en: 'The skewer', p: 4, pasos: [
    { t: 'Dale jaque al rey: cuando se corra, vas a poder comerte la dama que está atrás.', f: 'q3k3/8/8/8/8/8/8/4K2R', m: ['h8'] }] },
  { g: 'Trucos', n: 'Ataque descubierto', en: 'Discovered attack', p: 3, pasos: [
    { t: 'Al mover el alfil, la torre que está atrás da jaque. Aprovechá: corré el alfil atacando a la dama.', f: '4k3/8/8/7q/4B3/8/8/4R1K1', m: ['f3', 'g6'] }] },
  { g: 'Trucos', n: 'Jaque doble', en: 'Double check', p: 3, pasos: [
    { t: 'Dos piezas dan jaque a la vez. Tapar o comer a una no alcanza: el rey está obligado a moverse. Corré el alfil para que también dé jaque la torre.', f: 'rnbk1b1r/pp3ppp/2p5/4q3/4n3/8/PPPB1PPP/2KR1BNR', m: ['g5'] }] },
  { g: 'Trucos', n: 'Sacar al defensor', en: 'Removing the defender', p: 2, pasos: [
    { t: 'El caballo negro defiende al alfil de d7. Si comés al defensor, el alfil queda solo.', f: '6k1/3b1ppp/5n2/6B1/8/8/5PPP/3R2K1', m: ['f6'] }] },
  { g: 'Mates famosos', n: 'Mate Pastor', en: "Scholar's Mate", p: 5, pasos: [
    { t: 'Dama y alfil apuntan a f7, el punto más débil. Dá mate.', f: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq -', m: 'mate' },
    { t: 'Ahora te lo quieren hacer a vos. Jugás con negras: frená el mate en f7.', f: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq -', m: 'salvar' }] },
  { g: 'Mates famosos', n: 'Mate del loco', en: "Fool's Mate", p: 1, pasos: [
    { t: 'El mate más rápido que existe: dos jugadas. Las blancas abrieron el camino a su rey. Jugás con negras.', f: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq -', m: 'mate' }] },
  { g: 'Mates famosos', n: 'Mate de la coz', en: 'Smothered mate', p: 2, pasos: [
    { t: 'El rey encerrado por sus propias piezas. Son dos jugadas: primero regalá la dama en g8, después salta el caballo.', f: '5r1k/6pp/7N/8/8/1Q6/8/6K1', m: 'mate2' }] },
  { g: 'Mates famosos', n: 'Mate árabe', en: 'Arabian mate', p: 4, pasos: [
    { t: 'Torre y caballo juntos. El caballo cuida a la torre y le tapa la salida al rey.', f: '7k/R7/5N2/8/8/8/8/6K1', m: 'mate' }] },
  { g: 'Mates famosos', n: 'Mate de Légal', en: "Légal's Mate", p: 3, pasos: [
    { t: 'Las negras se comieron la dama y se olvidaron del rey. Mate en dos: alfil y después caballo.', f: 'r2qkbnr/ppp2p1p/3p2p1/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq -', m: 'mate2' }] },
  { g: 'Principios', n: 'Ocupar el centro', en: 'Control the center', p: 1, pasos: [
    { t: 'Desde el centro las piezas llegan a todos lados. Empezá con un peón al centro.', f: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', m: ['e4', 'd4'] }] },
  { g: 'Principios', n: 'Sacar las piezas', en: 'Develop your pieces', p: 2, pasos: [
    { t: 'Cada jugada tiene que sumar una pieza nueva. Sacá un caballo que además ataque algo.', f: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -', m: ['g1f3'] },
    { t: 'La dama blanca salió demasiado temprano. Jugás con negras: defendé el peón de e5 sacando un caballo.', f: 'rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq -', m: ['b8c6'] }] },
  { g: 'Principios', n: 'Enrocar temprano', en: 'Castle early', p: 4, pasos: [
    { t: 'Ya salieron el caballo y el alfil. Poné al rey a salvo y sumá la torre al juego.', f: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq -', m: 'enroque' }] },
  { g: 'Medio juego', n: 'Columna abierta', en: 'Open file', p: 4, pasos: [
    { t: 'Una columna sin peones es una autopista para la torre. Ocupá la columna d.', f: '2r3k1/pp3ppp/4p3/8/8/4P3/PP3PPP/R5K1', m: ['d1'] }] },
  { g: 'Medio juego', n: 'La torre en séptima', en: 'Rook on the seventh', p: 4, pasos: [
    { t: 'En la séptima fila la torre ataca los peones y encierra al rey. Metela ahí.', f: '6k1/pp3pp1/7p/8/8/8/PP3PPP/3R2K1', m: ['d7'] }] },
  { g: 'Medio juego', n: 'Caballo bien plantado', en: 'Knight outpost', p: 2, pasos: [
    { t: 'Un caballo en el centro, cuidado por un peón y que ningún peón puede echar, vale oro. Buscá esa casilla.', f: 'r4rk1/pp3ppp/3p4/8/4P3/2N5/PPP2PPP/R4RK1', m: ['d5'] }] },
  { g: 'Medio juego', n: 'La diagonal larga', en: 'Long diagonal', p: 3, pasos: [
    { t: 'Un alfil encerrado no juega. Ponelo en la diagonal más larga, apuntando al rey.', f: 'r5k1/ppp2ppp/8/8/8/1P6/P1PP1PPP/R1B3K1', m: ['b2'] }] },
  { g: 'Medio juego', n: 'Cambiar cuando ganás', en: 'Trade when ahead', p: 5, pasos: [
    { t: 'Tenés una torre de más. Con menos piezas en la mesa, la ventaja pesa más: cambiá las damas.', f: '3q1r2/5pkp/6p1/8/8/8/3Q1PPP/1R1R2K1', m: ['d8'] }] },
  { g: 'Medio juego', n: 'Ataque al rey enrocado', en: 'Attack on the castled king', p: 3, pasos: [
    { t: 'El sacrificio clásico: el alfil se entrega en h7 para sacar al rey. Después llegan caballo y dama.', f: 'r1bq1rk1/ppp1nppp/4p3/3pP3/3P4/3B1N2/PPP2PPP/R1BQK2R w KQ -', m: ['h7'] }] },
  { g: 'Finales', n: 'Mate con dos torres', en: 'Two-rook mate', p: 4, pasos: [
    { t: 'La escalera: una torre cierra una fila y la otra da jaque en la siguiente. Empujalo hasta el borde y dale mate. El rival se defiende.', f: '8/8/8/4k3/8/8/8/R3K2R', m: 'ganar', max: 25 }] },
  { g: 'Finales', n: 'Mate con dama', en: 'Queen mate', p: 5, pasos: [
    { t: 'Encerrá al rey con la dama, acercá tu rey y dale mate en el borde. Cuidado con el ahogado.', f: '8/8/8/4k3/8/8/8/3QK3', m: 'ganar', max: 30 }] },
  { g: 'Finales', n: 'Mate con torre', en: 'Rook mate', p: 4, pasos: [
    { t: 'Es el más difícil de los básicos. La torre arma una caja y tu rey ayuda a achicarla.', f: '8/8/8/4k3/8/8/8/R3K3', m: 'ganar', max: 50 }] },
  { g: 'Finales', n: 'Rey activo', en: 'Active king', p: 6, pasos: [
    { t: 'En el final el rey pelea. Ponelo delante de tu peón, abrile paso y coroná.', f: '4k3/8/4K3/4P3/8/8/8/8', m: 'coronarbot', max: 20 }] },
  { g: 'Finales', n: 'La regla del cuadrado', en: 'Rule of the square', p: 1, pasos: [
    { t: 'Imaginá un cuadrado desde el peón hasta la última fila. Si el rey rival no entra en él, no llega. Corré.', f: '8/8/8/8/P6k/8/8/7K', m: 'coronarbot', max: 12 }] },
  { g: 'Finales', n: 'Defender con el rey', en: 'Holding the draw', p: 6, pasos: [
    { t: 'Jugás con negras y tenés un peón menos, pero se puede empatar. Quedate delante del peón y resistí 12 jugadas.', f: '4k3/8/8/4K3/4P3/8/8/8 b - -', m: 'tablas', max: 12 }] },
  { g: 'Finales', n: 'La ruptura', en: 'Pawn breakthrough', p: 1, pasos: [
    { t: 'Tres peones contra tres. Regalá uno para que otro pase y corone.', f: '8/ppp5/8/PPP5/8/7k/8/7K', m: ['b6'] }] },
];
// Aperturas en notación española (C caballo, A alfil, T torre, D dama, R rey)
const APERTURAS = [
  ['Apertura italiana', 'e4 e5 Cf3 Cc6 Ac4', 'Desarrolla rápido y apunta al punto débil f7. La mejor para empezar.', 1],
  ['Giuoco Piano', 'e4 e5 Cf3 Cc6 Ac4 Ac5', 'Los dos alfiles afuera, juego tranquilo.'],
  ['Gambito Evans', 'e4 e5 Cf3 Cc6 Ac4 Ac5 b4', 'Regala un peón para ganar tiempo y atacar.'],
  ['Defensa de los dos caballos', 'e4 e5 Cf3 Cc6 Ac4 Cf6', 'Las negras contraatacan el peón de e4.'],
  ['Apertura española', 'e4 e5 Cf3 Cc6 Ab5', 'Presiona al caballo que defiende e5. Una de las más antiguas y jugadas.', 1],
  ['Española, defensa Morphy', 'e4 e5 Cf3 Cc6 Ab5 a6', 'Las negras le preguntan al alfil qué piensa hacer.'],
  ['Española, defensa berlinesa', 'e4 e5 Cf3 Cc6 Ab5 Cf6', 'Muy sólida.'],
  ['Apertura escocesa', 'e4 e5 Cf3 Cc6 d4', 'Abre el centro enseguida.', 1],
  ['Apertura de los cuatro caballos', 'e4 e5 Cf3 Cc6 Cc3 Cf6', 'Todos los caballos salen a jugar.'],
  ['Defensa Petrov', 'e4 e5 Cf3 Cf6', 'Las negras copian y atacan e4.'],
  ['Defensa Philidor', 'e4 e5 Cf3 d6', 'Sólida, pero un poco encerrada.'],
  ['Gambito de rey', 'e4 e5 f4', 'Ofrece un peón para atacar. Divertida y arriesgada.', 1],
  ['Apertura vienesa', 'e4 e5 Cc3', 'Prepara f4 con más calma.'],
  ['Apertura de alfil', 'e4 e5 Ac4', 'Mira a f7 desde la segunda jugada.'],
  ['Ataque Pastor', 'e4 e5 Dh5', 'Busca el mate en cuatro. Defendé e5 con Cc6 y después echá a la dama.'],
  ['Defensa siciliana', 'e4 c5', 'Pelea el centro desde el costado. Partidas con mucha acción.', 1],
  ['Siciliana abierta', 'e4 c5 Cf3 d6 d4', 'Las blancas abren el centro.'],
  ['Siciliana Najdorf', 'e4 c5 Cf3 d6 d4 cxd4 Cxd4 Cf6 Cc3 a6', 'Lleva el nombre de Miguel Najdorf, gran maestro argentino nacido en Polonia.', 1],
  ['Siciliana del dragón', 'e4 c5 Cf3 d6 d4 cxd4 Cxd4 Cf6 Cc3 g6', 'El alfil de g7 respira fuego por la diagonal.'],
  ['Siciliana Alapin', 'e4 c5 c3', 'Prepara d4 con apoyo.'],
  ['Defensa francesa', 'e4 e6', 'Sólida: arma una pared y después golpea el centro.', 1],
  ['Francesa, variante del avance', 'e4 e6 d4 d5 e5', 'Las blancas ganan espacio.'],
  ['Defensa Caro-Kann', 'e4 c6', 'Muy firme, difícil de romper.', 1],
  ['Defensa escandinava', 'e4 d5', 'Desafía al peón de e4 en la primera jugada.'],
  ['Defensa Alekhine', 'e4 Cf6', 'Invita a los peones blancos a avanzar de más.'],
  ['Defensa Pirc', 'e4 d6 d4 Cf6', 'Deja el centro y lo ataca después.'],
  ['Defensa moderna', 'e4 g6', 'El alfil va a g7 primero.'],
  ['Gambito de dama', 'd4 d5 c4', 'Ofrece un peón del costado para dominar el centro.', 1],
  ['Gambito de dama rehusado', 'd4 d5 c4 e6', 'Las negras sostienen el centro.'],
  ['Gambito de dama aceptado', 'd4 d5 c4 dxc4', 'Las negras se lo comen, pero no les conviene aferrarse.'],
  ['Defensa eslava', 'd4 d5 c4 c6', 'Defiende d5 sin encerrar al alfil.'],
  ['Sistema Londres', 'd4 d5 Af4', 'Siempre las mismas jugadas: fácil de aprender.', 1],
  ['Sistema Londres', 'd4 Cf6 Af4', 'Siempre las mismas jugadas: fácil de aprender.'],
  ['Defensa india de rey', 'd4 Cf6 c4 g6 Cc3 Ag7', 'Deja crecer el centro y ataca al rey.', 1],
  ['Defensa Grünfeld', 'd4 Cf6 c4 g6 Cc3 d5', 'Golpea el centro enseguida.'],
  ['Defensa nimzoindia', 'd4 Cf6 c4 e6 Cc3 Ab4', 'Clava el caballo de c3.'],
  ['Defensa india de dama', 'd4 Cf6 c4 e6 Cf3 b6', 'El otro alfil mira toda la diagonal larga.'],
  ['Defensa Benoni', 'd4 Cf6 c4 c5', 'Partida desequilibrada, con pelea.'],
  ['Defensa holandesa', 'd4 f5', 'Busca atacar por el lado del rey.'],
  ['Apertura inglesa', 'c4', 'Controla el centro desde el costado.', 1],
  ['Apertura Réti', 'Cf3 d5 c4', 'Primero las piezas, después el centro.'],
  ['Apertura de peón de rey', 'e4', 'Abre camino a la dama y al alfil.'],
  ['Partida abierta', 'e4 e5', 'Los dos ocupan el centro.'],
  ['Apertura de caballo de rey', 'e4 e5 Cf3', 'Desarrolla y ataca e5 a la vez.'],
  ['Apertura de peón de dama', 'd4', 'El peón ya nace defendido por la dama.'],
  ['Partida cerrada', 'd4 d5', 'Juego más lento y estratégico.'],
  ['Defensa india', 'd4 Cf6', 'Las negras esperan y muestran flexibilidad.'],
  ['Apertura Réti', 'Cf3', 'Flexible: no muestra las cartas.'],
];
// Nombres en inglés
const AP_EN = {"Apertura italiana": "Italian Game", "Giuoco Piano": "Giuoco Piano", "Gambito Evans": "Evans Gambit", "Defensa de los dos caballos": "Two Knights Defense", "Apertura española": "Ruy Lopez", "Española, defensa Morphy": "Ruy Lopez, Morphy Defense", "Española, defensa berlinesa": "Ruy Lopez, Berlin Defense", "Apertura escocesa": "Scotch Game", "Apertura de los cuatro caballos": "Four Knights Game", "Defensa Petrov": "Petrov Defense", "Defensa Philidor": "Philidor Defense", "Gambito de rey": "King's Gambit", "Apertura vienesa": "Vienna Game", "Apertura de alfil": "Bishop's Opening", "Ataque Pastor": "Wayward Queen Attack", "Defensa siciliana": "Sicilian Defense", "Siciliana abierta": "Open Sicilian", "Siciliana Najdorf": "Sicilian, Najdorf Variation", "Siciliana del dragón": "Sicilian, Dragon Variation", "Siciliana Alapin": "Sicilian, Alapin Variation", "Defensa francesa": "French Defense", "Francesa, variante del avance": "French, Advance Variation", "Defensa Caro-Kann": "Caro-Kann Defense", "Defensa escandinava": "Scandinavian Defense", "Defensa Alekhine": "Alekhine's Defense", "Defensa Pirc": "Pirc Defense", "Defensa moderna": "Modern Defense", "Gambito de dama": "Queen's Gambit", "Gambito de dama rehusado": "Queen's Gambit Declined", "Gambito de dama aceptado": "Queen's Gambit Accepted", "Defensa eslava": "Slav Defense", "Sistema Londres": "London System", "Defensa india de rey": "King's Indian Defense", "Defensa Grünfeld": "Grünfeld Defense", "Defensa nimzoindia": "Nimzo-Indian Defense", "Defensa india de dama": "Queen's Indian Defense", "Defensa Benoni": "Benoni Defense", "Defensa holandesa": "Dutch Defense", "Apertura inglesa": "English Opening", "Apertura Réti": "Réti Opening", "Apertura de peón de rey": "King's Pawn Game", "Partida abierta": "Open Game", "Apertura de caballo de rey": "King's Knight Opening", "Apertura de peón de dama": "Queen's Pawn Game", "Partida cerrada": "Closed Game", "Defensa india": "Indian Defense"};
const PALABRAS = [ // español, inglés, detalle, casillas para mostrar en el tablero
  ['Las piezas', 'The pieces', [
    ['Peón', 'Pawn', 'No lleva letra', 1], ['Caballo', 'Knight', 'C en español, N en inglés', 2], ['Alfil', 'Bishop', 'A en español, B en inglés', 3],
    ['Torre', 'Rook', 'T en español, R en inglés', 4], ['Dama', 'Queen', 'D en español, Q en inglés', 5], ['Rey', 'King', 'R en español, K en inglés', 6]]],
  ['El tablero', 'The board', [
    ['Tablero', 'Board', 'Ocho por ocho: 64 casillas', 'todo'], ['Casilla', 'Square', 'Por ejemplo, e4', 'e4'], ['Columna', 'File', 'De arriba abajo, con letra', 'columna'],
    ['Fila', 'Rank', 'De lado a lado, con número', 'fila'], ['Diagonal', 'Diagonal', 'El camino del alfil', 'diagonal'], ['Centro', 'Center', 'Las cuatro casillas clave', 'centro'],
    ['Flanco de rey', 'Kingside', 'Columnas e a h', 'reyf'], ['Flanco de dama', 'Queenside', 'Columnas a a d', 'damaf']]],
  ['Las jugadas', 'The moves', [
    ['Blancas y negras', 'White and Black', ''], ['Jugada', 'Move', ''], ['Comer', 'Capture', 'Se anota con x'], ['Jaque', 'Check', 'Se anota con +'], ['Jaque mate', 'Checkmate', 'Se anota con #'],
    ['Enroque corto', 'Kingside castling', 'O-O'], ['Enroque largo', 'Queenside castling', 'O-O-O'], ['Comer al paso', 'En passant', 'Se dice en francés'], ['Coronar', 'Promote', 'Se anota con ='],
    ['Ahogado', 'Stalemate', ''], ['Tablas', 'Draw', 'Empate'], ['Abandonar', 'Resign', ''], ['Horquilla', 'Fork', ''], ['Clavada', 'Pin', ''], ['Pincho', 'Skewer', ''], ['Sacrificio', 'Sacrifice', ''],
    ['Apertura', 'Opening', ''], ['Medio juego', 'Middlegame', ''], ['Final', 'Endgame', '']]],
];

// Secciones de Aprender: título, inglés, pieza, detalle, grupos de lecciones
const SECCIONES = [
  ['pasos', 'Primeros pasos', 'First steps', 2, 'Las piezas y las reglas', ['Las piezas', 'Las reglas', 'Jugadas especiales']],
  ['aperturas', 'Aperturas', 'Openings', 1, 'Cómo empezar bien una partida', ['Principios']],
  ['medio', 'Medio juego', 'Middlegame', 3, 'Planes, ataques y piezas activas', ['Medio juego']],
  ['finales', 'Finales', 'Endgames', 6, 'Dar mate y coronar contra el bot', ['Finales']],
  ['tactica', 'Táctica', 'Tactics', 5, 'Trucos para ganar piezas', ['Trucos']],
  ['mates', 'Mates famosos', 'Famous checkmates', 4, 'Los que todos conocen', ['Mates famosos']],
  ['lenguaje', 'Casillas y palabras', 'Squares and words', 9, 'Leer el tablero, español e inglés', []],
  ['partidas', 'Tipos de partida', 'Ways to play', 14, 'Las reglas de cada una, paso a paso', []],
  ['relojes', 'El reloj', 'The chess clock', 12, 'Cómo se usa y cómo corre cada modo', []],
  ['pensar', 'Pensar y competir', 'Think and compete', 14, 'Qué mirar antes de mover y cómo es un torneo', []],
];
// Cómo se juega cada tipo de partida: t texto, f posición, j jugadas que se muestran, c casillas, fl flechas
const COMO = {
  clasico: [
    { t: 'Ganás si das jaque mate: atacar al rey sin que pueda escapar. Mirá la torre.', f: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - -', j: ['e1e8'] },
    { t: 'Empiezan las blancas y se juega una vez cada uno. Para comer, se cae en la casilla de la pieza rival.', f: 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -', j: ['e4d5'] },
    { t: 'Si atacan a tu rey, estás en jaque y tenés que resolverlo enseguida.', f: '4k3/8/8/8/8/8/3P1P2/r3K3 w - -', j: ['e1e2'] },
    { t: 'También puede ser empate. Acá las negras no tienen jugadas y no están en jaque: se llama ahogado.', f: 'k7/2Q5/8/8/8/8/8/2K5 b - -' }],
  peones: [
    { t: 'Cada uno tiene solo el rey y los ocho peones.', f: '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - -', j: ['e2e4'] },
    { t: 'Gana el primero que lleva un peón hasta el otro lado.', f: '4k3/2P5/8/8/8/8/5p2/8 w - -', j: ['c7c8'] },
    { t: 'Buscá un peón que no tenga rivales adelante ni a los costados: ese puede correr solo.', f: '4k3/pp6/8/8/8/8/6PP/4K3 w - -', j: ['h2h4'], fl: [['h2', 'h8']] },
    { t: 'El rey ayuda mucho: come peones y frena a los del rival.', f: '4k3/8/8/3p4/4K3/8/7P/8 w - -', j: ['e4d5'] }],
  colina: [
    { t: 'Se juega como siempre, pero hay otra forma de ganar: llevar tu rey a una de las cuatro casillas del centro.', f: '4k3/ppp2ppp/8/8/8/4K3/PPP2PPP/8 w - -', c: ['d4', 'e4', 'd5', 'e5'], j: ['e3e4'] },
    { t: 'El rey no puede pararse donde lo atacan. Usá tus piezas para cuidar el centro.', f: '4k3/ppp2ppp/2n5/8/8/4K3/PPP2PPP/8 w - -', c: ['d4', 'e5'], fl: [['c6', 'd4', '#d9431f'], ['c6', 'e5', '#d9431f']] },
    { t: 'Al principio salir con el rey es peligroso. Conviene cuando quedan pocas piezas.', f: '4k3/ppp2ppp/8/8/8/8/PPP2PPP/4K3 w - -', fl: [['e1', 'e4']] }],
  jaques: [
    { t: 'Se juega como siempre, pero también gana el primero que da tres jaques.', f: 'rnb1kbnr/pppp1ppp/8/8/8/8/PPPP1PPP/RNBQKBNR w KQkq -', j: ['d1e2'] },
    { t: 'A veces conviene entregar una pieza para sumar un jaque.', f: 'rnbqkbnr/pppp1ppp/8/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq -', j: ['c4f7'] },
    { t: 'Cuidá a tu rey desde el principio: enrocá temprano.', f: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq -', j: ['e1g1'] }],
  960: [
    { t: 'La primera fila sale sorteada, y las negras quedan enfrentadas igual. Cada partida empieza distinta.', f: 'rqknbrnb/pppppppp/8/8/8/8/PPPPPPPP/RQKNBRNB w - -' },
    { t: 'Las piezas se mueven como siempre. Acá se juega sin enroque.', f: 'rqknbrnb/pppppppp/8/8/8/8/PPPPPPPP/RQKNBRNB w - -', c: ['c1', 'c8'] },
    { t: 'No sirven las aperturas de memoria. Pensá en el centro, sacá las piezas y cuidá a tu rey.', f: 'rqknbrnb/pppppppp/8/8/8/8/PPPPPPPP/RQKNBRNB w - -', j: ['e2e4'] }],
  ventaja: [
    { t: 'Las negras empiezan sin la dama. Sirve para emparejar con alguien más fuerte.', f: 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', c: ['d8'] },
    { t: 'Cambiá piezas cuando puedas: con menos piezas en la mesa, tu dama pesa más.', f: 'rnb1kbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -', j: ['e4d5'] },
    { t: 'No salgas apurado con la dama. Primero sacá caballos y alfiles.', f: 'rnb1kbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq -', j: ['g1f3'] }],
};
const CONSEJOS = {
  reloj: ['Cómo se usa', [['Primero se mueve, después se toca', 'Al tocar tu lado para tu tiempo y arranca el del rival.'], ['Empiezan las blancas', 'En esta pantalla, tocá la mitad de las blancas para empezar.'], ['Si llegás a cero, perdés', 'Salvo que al rival no le alcancen las piezas para dar mate: ahí es empate.'], ['Si hay un problema, pausa', 'Se para, se arregla y se sigue.']]],
  medio: ['Qué plan hacer', [['¿Qué rey está más expuesto?', 'Llevá tus piezas hacia ese lado.'], ['¿Cuál es tu peor pieza?', 'Mejorala antes de atacar.'], ['¿Hay columnas abiertas?', 'Son para las torres.'], ['¿Vas ganando en material?', 'Cambiá piezas, no peones.'], ['¿Vas perdiendo?', 'Complicá y evitá los cambios.']]],
  finales: ['Ideas de los finales', [['El rey sale a pelear', 'Sin damas en la mesa, el centro es seguro.'], ['Los peones pasados se empujan', 'Obligan al rival a frenarlos.'], ['La torre va detrás del peón', 'Tanto del tuyo como del rival.'], ['Rey y peón contra rey', 'Si tu rey llega a sexta fila delante del peón, ganás.']]],
  pensar: ['Antes de mover', [['¿Qué me amenaza su última jugada?', 'Es la pregunta que más partidas salva.'], ['¿Hay jaques, capturas o amenazas?', 'Miralos siempre, para vos y para el rival.'], ['¿Mi pieza queda defendida?', 'Contá atacantes y defensores.'], ['¿Tengo una jugada mejor?', 'Si encontraste una buena, buscá otra.'], ['Ahora sí, mové', 'Con la mano tranquila.']]],
  torneo: ['En un torneo', [['Pieza tocada, pieza movida', 'Si la tocás, tenés que jugarla. Para acomodarla, avisá antes: “compongo”.'], ['El reloj se toca con la misma mano', 'La que movió la pieza.'], ['Se saluda al empezar y al terminar', 'Ganes o pierdas.'], ['Para abandonar', 'Decilo o acostá tu rey, y dá la mano.'], ['Silencio', 'No se habla ni se ayuda a otros.']]],
};
