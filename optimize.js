const sharp = require('sharp');
const glob = require('glob');
const fs = require('fs');
const path = require('path'); // Node.js'in dahili 'path' modülünü kullanıyoruz

// === AYARLAR ===

// 1. İndirdiğiniz 5.5 GB'lık tüm dosyaların bulunduğu ana klasörün adı
const INPUT_ROOT = './OSS_DOWNLOAD'; 

// 2. Optimize edilmiş dosyaların kopyalanacağı ana klasörün adı
const OUTPUT_ROOT = './OPTIMIZE_EDILMIS';

// 3. Görsellerin maksimum genişliği (bu değeri aşanlar küçültülür)
const MAX_WIDTH = 1200;

// 4. WebP sıkıştırma kalitesi (1-100, 80 idealdir)
const WEBP_QUALITY = 80; 

// === /AYARLAR ===

// Çıkış klasörü (OUTPUT_ROOT) yoksa oluştur
if (!fs.existsSync(OUTPUT_ROOT)) {
  fs.mkdirSync(OUTPUT_ROOT, { recursive: true });
}

async function optimizeImages() {
  console.log('Görseller aranıyor (bu işlem biraz sürebilir)...');
  
  // 1. INPUT_ROOT içindeki TÜM .jpg, .jpeg, .png dosyalarını bul
  // (path.join ile işletim sistemi uyumlu hale getirildi)
  const pattern = path.join(INPUT_ROOT, '**', '*.{jpg,jpeg,png}');
  
  // glob'un Windows'ta düzgün çalışması için yolları '/' ile değiştir
  const files = glob.sync(pattern.replace(/\\/g, '/'), { nodir: true });

  if (files.length === 0) {
    console.log('İşlenecek resim bulunamadı.');
    return;
  }
  console.log(`Toplam ${files.length} adet görsel bulundu. İşlem başlıyor...`);

  let optimizedCount = 0;
  let skippedCount = 0;

  // 2. Bulunan her dosyayı döngüye al
  for (const file of files) {
    // İşletim sistemi farketmeksizin kontrol için yolu '/' formatına getir
    const normalizedFile = file.replace(/\\/g, '/');

    // 3. 'thumbnail' klasörü içindeyse bu dosyayı atla
    if (normalizedFile.includes('/thumbnail/')) {
      console.log(`-> ATLANIYOR (Thumbnail): ${file}`);
      skippedCount++;
      continue; // Bu dosyayı geç, sonraki dosyaya bak
    }

    try {
      // 4. Çıkış yolunu (output path) hesapla
      // Dosyanın INPUT_ROOT'a göre göreceli yolunu al
      // örn: product_images/20250728/original/image.jpg
      const relativePath = path.relative(INPUT_ROOT, file);

      // Göreceli yolun uzantısını .webp yap
      // örn: product_images/20250728/original/image.webp
      const newRelativePath = relativePath.replace(/\.(jpg|jpeg|png)$/i, '.webp');

      // Yeni dosyanın tam çıkış yolunu oluştur
      // örn: ./OPTIMIZE_EDILMIS/product_images/20250728/original/image.webp
      const outputFilePath = path.join(OUTPUT_ROOT, newRelativePath);

      // Çıkış klasörünün (örn: .../original/) var olduğundan emin ol
      const outputDir = path.dirname(outputFilePath);
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }

      // 5. Sharp ile optimizasyon işlemi
      await sharp(file)
        .resize({ width: MAX_WIDTH, withoutEnlargement: true }) // 1200px'den genişse küçült, küçükse BÜYÜTME
        .webp({ quality: WEBP_QUALITY }) // WebP formatına çevir
        .toFile(outputFilePath);

      console.log(`BAŞARILI: ${relativePath}`);
      optimizedCount++;

    } catch (err) {
      console.error(`HATA: ${file} işlenemedi.`, err);
    }
  }

  console.log('\n--- İŞLEM TAMAMLANDI ---');
  console.log(`Optimize Edilen: ${optimizedCount}`);
  console.log(`Atlanan (Thumbnail): ${skippedCount}`);
}

// Betiği çalıştır
optimizeImages();