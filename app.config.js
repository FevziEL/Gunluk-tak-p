// Kişisel profil (yaş, kilo...) depoya konmaz. Varsa git dışındaki kisisel.local.json dosyasından APK'ya eklenir.
const fs = require('fs');
const path = require('path');
module.exports = ({ config }) => {
  const dosya = path.join(__dirname, 'kisisel.local.json');
  const profil = fs.existsSync(dosya) ? JSON.parse(fs.readFileSync(dosya, 'utf8')) : {};
  return { ...config, extra: { ...config.extra, profil } };
};
