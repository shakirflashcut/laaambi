/* ============================================================
   config.js  —  Yahan se aap game ki settings badal sakte ho
   ============================================================ */
window.CONFIG = {
  gameName: 'LAMBI SADAK',

  // ---- Gaadi ----
  carColor: '#a80509',        // body ka colour
  plateText: 'SADAK 01',      // number plate

  // Apna 3D model lagana ho to: car.glb ko isi folder me daalo
  // aur neeche 'car.glb' likh do. Khaali ('') rakhoge to game ki apni gaadi chalegi.
  carModel: '',
  carModelLength: 3.45,       // gaadi ki lambai (metre)
  carModelRotate: 180,        // agar gaadi ulti dikhe to 0 / 90 / 180 / 270 try karo

  // ---- Driving ----
  topSpeed: 140,              // km/h
  autoDriveSpeed: 75,         // km/h (auto mode)

  // ---- Duniya ----
  startTime: 'golden',        // 'morning' | 'day' | 'golden' | 'night'
  seed: 11,                   // number badloge to poori sadak aur pahaad badal jayenge

  // ---- Quality ----  'auto' | 'low' | 'medium' | 'high'
  quality: 'auto'
};
