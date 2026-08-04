import type { FullConfig } from "@playwright/test";

/**
 * Dev sunucusunda her rota ilk isteğinde derlenir. Beş worker soğuk sunucuya
 * aynı anda vurunca bu derleme beklemesi testlerin zaman aşımına dönüşüyor ve
 * paket, hiçbir şey bozulmamışken kırmızı geliyordu.
 *
 * Testler başlamadan önce editörün geçtiği rotaları sırayla bir kez ısıtırız;
 * sunucu zaten ayaktaysa bu adım birkaç yüz milisaniye sürer.
 */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use?.baseURL ?? "http://localhost:3000";

  // `/builder/warmup` gerçek bir belge değil; amaç yalnızca dinamik editör
  // rotasını derletmek, dönen 404 içeriği önemli değil.
  for (const route of ["/", "/builder", "/builder/warmup"]) {
    try {
      await fetch(new URL(route, baseURL));
    } catch {
      // Sunucuya ulaşılamıyorsa asıl hatayı testlerin kendisi bildirsin.
    }
  }
}
