/*
 * The ป.6 geography question bank (spec §5): 60 missions, half map skills
 * (coordinates, key lines, direction and scale), half real geography
 * (places, landforms, hazards).
 *
 * Point coordinates come from the cited Wikipedia articles (their GeoHack
 * coordinates). Zones are hand-drawn outlines traced over the Natural Earth
 * relief and borders in public/geo/, generous on purpose: they answer
 * "roughly where", which is what ป.6 asks. missions.test.ts checks every
 * point lies in the country it claims and every zone stays in the region.
 */

import type { LonLat } from "./geo";
import type { Category, Mission } from "./types";

export const CATEGORY_LABEL: Record<Category, { th: string; icon: string }> = {
  coords: { th: "อ่านพิกัด", icon: "🧭" },
  line: { th: "เส้นสำคัญ", icon: "🌐" },
  direction: { th: "ทิศและมาตราส่วน", icon: "➡️" },
  place: { th: "หาสถานที่", icon: "📍" },
  terrain: { th: "ภูมิประเทศ", icon: "🏔️" },
  disaster: { th: "ภัยพิบัติ", icon: "🌋" },
};

const WIKI = (title: string) => `Wikipedia: ${title} (พิกัด)`;
const TRACED = (title: string) => `วาดจากภาพนูนต่ำและเส้นเขตแดน Natural Earth เทียบกับ Wikipedia: ${title} (ขอบเขตโดยประมาณ)`;

const BKK: LonLat = [100.5018, 13.7563];
const HANOI: LonLat = [105.8342, 21.0278];
const KL: LonLat = [101.6869, 3.139];
const MANILA: LonLat = [120.9842, 14.5995];
const SINGAPORE: LonLat = [103.8198, 1.3521];

/** Great-circle destination: where `km` along compass `bearing` lands. */
function dest([lon, lat]: LonLat, bearing: number, km: number): LonLat {
  const R = 6371.0088, d = km / R, b = (bearing * Math.PI) / 180;
  const f1 = (lat * Math.PI) / 180, l1 = (lon * Math.PI) / 180;
  const f2 = Math.asin(Math.sin(f1) * Math.cos(d) + Math.cos(f1) * Math.sin(d) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(f1), Math.cos(d) - Math.sin(f1) * Math.sin(f2));
  return [(l2 * 180) / Math.PI, (f2 * 180) / Math.PI];
}

const coords = (id: string, level: 1 | 2 | 3, lat: number, lon: number, country: string, knowledge: string, source: string): Mission => ({
  id, category: "coords", level, view: "asean", hideCoords: true, country,
  prompt: `ละติจูด ${Math.abs(lat)}°${lat === 0 ? "" : lat > 0 ? "N" : "S"} ลองจิจูด ${lon}°E อยู่ตรงไหน`,
  target: { kind: "point", at: [lon, lat] }, knowledge, source,
});

export const MISSIONS: Mission[] = [
  // 🧭 อ่านพิกัด (10)
  coords("c-15-100", 1, 15, 100, "THA", "อยู่กลางภาคกลางของไทย ใกล้จังหวัดชัยนาทและอุทัยธานี", WIKI("Chai Nat")),
  coords("c-20-100", 1, 20, 100, "THA", "ใกล้สามเหลี่ยมทองคำ จุดที่ไทย ลาว และเมียนมาพบกันริมแม่น้ำโขง", WIKI("Golden Triangle (Southeast Asia)")),
  coords("c-21-106", 1, 21, 106, "VNM", "ใกล้กรุงฮานอย เมืองหลวงของเวียดนาม ริมแม่น้ำแดง", WIKI("Hanoi")),
  coords("c-0-110", 2, 0, 110, "IDN", "บนเกาะบอร์เนียว ใกล้เมืองพอนเทียนัคของอินโดนีเซีย ซึ่งเส้นศูนย์สูตรผ่านกลางเมือง", WIKI("Pontianak")),
  coords("c-10-106", 2, 10, 106, "VNM", "สามเหลี่ยมปากแม่น้ำโขงในเวียดนาม ที่ราบดินตะกอนอุดมสมบูรณ์ ปลูกข้าวมาก", WIKI("Mekong Delta")),
  coords("c-17-96", 2, 17, 96, "MMR", "ใกล้นครย่างกุ้งของเมียนมา บนที่ราบปากแม่น้ำอิรวดี", WIKI("Yangon")),
  coords("c-12-105", 2, 12, 105, "KHM", "กลางประเทศกัมพูชา ใกล้กรุงพนมเปญ เมืองหลวง", WIKI("Phnom Penh")),
  coords("c-18-103", 2, 18, 103, "LAO", "ใกล้นครหลวงเวียงจันทน์ของลาว ริมแม่น้ำโขงตรงข้ามจังหวัดหนองคาย", WIKI("Vientiane")),
  coords("c-15-121", 3, 15, 121, "PHL", "บนเกาะลูซอน เกาะใหญ่ที่สุดของฟิลิปปินส์ ทางเหนือของกรุงมะนิลา", WIKI("Luzon")),
  coords("c-7s-110", 3, -7, 110, "IDN", "บนเกาะชวา ใกล้เมืองเซมารังของอินโดนีเซีย ละติจูด S คือใต้เส้นศูนย์สูตร", WIKI("Semarang")),

  // 🌐 เส้นสำคัญ (5)
  {
    id: "l-equator-idn", hintAt: [113.5, 0], category: "line", level: 1, view: "asean",
    prompt: "ปักหมุดบนเส้นศูนย์สูตร (0°) ตรงที่ผ่านแผ่นดินอินโดนีเซีย",
    target: { kind: "line", axis: "lat", value: 0, onCountry: "IDN" },
    knowledge: "เส้นศูนย์สูตรผ่านเกาะสุมาตรา บอร์เนียว และสุลาเวสี จึงร้อนชื้นและฝนตกเกือบทั้งปี",
    source: WIKI("Equator"),
  },
  {
    id: "l-10n-tha", hintAt: [99.0, 10], category: "line", level: 2, view: "thailand",
    prompt: "ปักหมุดบนเส้นละติจูด 10°N ที่ผ่านประเทศไทย",
    target: { kind: "line", axis: "lat", value: 10, onCountry: "THA" },
    knowledge: "ละติจูด 10°N ผ่านภาคใต้ตอนบนของไทย แถบจังหวัดระนองและชุมพร",
    source: WIKI("Chumphon province"),
  },
  {
    id: "l-100e-tha", hintAt: [100, 15], category: "line", level: 2, view: "thailand",
    prompt: "ปักหมุดบนเส้นลองจิจูด 100°E ที่ผ่านประเทศไทย",
    target: { kind: "line", axis: "lon", value: 100, onCountry: "THA" },
    knowledge: "ลองจิจูด 100°E พาดผ่านไทยจากเหนือลงใต้ กรุงเทพฯ อยู่ทางตะวันออกของเส้นนี้เล็กน้อย",
    source: WIKI("100th meridian east"),
  },
  {
    id: "l-20n-lao", hintAt: [102.5, 20], category: "line", level: 3, view: "asean",
    prompt: "ปักหมุดบนเส้นละติจูด 20°N ที่ผ่านประเทศลาว",
    target: { kind: "line", axis: "lat", value: 20, onCountry: "LAO" },
    knowledge: "ละติจูด 20°N ผ่านภาคเหนือของลาว ใกล้เมืองหลวงพระบาง ซึ่งเป็นมรดกโลก",
    source: WIKI("Luang Prabang"),
  },
  {
    id: "l-105e-khm", hintAt: [105, 12.5], category: "line", level: 3, view: "asean",
    prompt: "ปักหมุดบนเส้นลองจิจูด 105°E ที่ผ่านประเทศกัมพูชา",
    target: { kind: "line", axis: "lon", value: 105, onCountry: "KHM" },
    knowledge: "ลองจิจูด 105°E ผ่านกลางกัมพูชา ใกล้กรุงพนมเปญที่แม่น้ำโขงไหลผ่าน",
    source: WIKI("Phnom Penh"),
  },

  // ➡️ ทิศและมาตราส่วน (9)
  {
    id: "d-bkk-n600", category: "direction", level: 1, view: "thailand", rings: [40, 100, 180],
    prompt: "จากกรุงเทพฯ ไปทางทิศเหนือ 600 กม. จะถึงตรงไหน",
    target: { kind: "point", at: dest(BKK, 0, 600) },
    knowledge: "ทิศเหนืออยู่ด้านบนของแผนที่ ละติจูด 1 องศายาวราว 111 กม. 600 กม. จึงขึ้นไปราว 5.4 องศา",
    source: "คำนวณจากพิกัดกรุงเทพฯ (" + WIKI("Bangkok") + ")",
  },
  {
    id: "d-bkk-s500", category: "direction", level: 2, view: "thailand", rings: [40, 100, 180],
    prompt: "จากกรุงเทพฯ ไปทางทิศใต้ 500 กม. จะถึงตรงไหน",
    target: { kind: "point", at: dest(BKK, 180, 500) },
    knowledge: "ทางใต้ของกรุงเทพฯ 500 กม. ตกลงในอ่าวไทย ไม่ไกลจากเกาะสมุย",
    source: "คำนวณจากพิกัดกรุงเทพฯ (" + WIKI("Bangkok") + ")",
  },
  {
    id: "d-bkk-e300", category: "direction", level: 2, view: "thailand", rings: [40, 100, 180],
    prompt: "จากกรุงเทพฯ ไปทางทิศตะวันออก 300 กม. จะถึงตรงไหน",
    target: { kind: "point", at: dest(BKK, 90, 300) },
    knowledge: "ทิศตะวันออกอยู่ทางขวามือของแผนที่ 300 กม. จากกรุงเทพฯ เลยชายแดนเข้าไปในกัมพูชา",
    source: "คำนวณจากพิกัดกรุงเทพฯ (" + WIKI("Bangkok") + ")",
  },
  {
    id: "d-bkk-w200", category: "direction", level: 2, view: "thailand", rings: [40, 100, 180],
    prompt: "จากกรุงเทพฯ ไปทางทิศตะวันตก 200 กม. จะถึงตรงไหน",
    target: { kind: "point", at: dest(BKK, 270, 200) },
    knowledge: "ทิศตะวันตกอยู่ทางซ้ายมือ 200 กม. จากกรุงเทพฯ ข้ามเทือกเขาตะนาวศรีเข้าไปในเมียนมา",
    source: "คำนวณจากพิกัดกรุงเทพฯ (" + WIKI("Bangkok") + ")",
  },
  {
    id: "d-bkk-ne450", category: "direction", level: 2, view: "thailand", rings: [40, 100, 180],
    prompt: "จากกรุงเทพฯ ไปทางทิศตะวันออกเฉียงเหนือ 450 กม. จะถึงตรงไหน",
    target: { kind: "point", at: dest(BKK, 45, 450) },
    knowledge: "ทิศตะวันออกเฉียงเหนืออยู่ระหว่างทิศเหนือกับทิศตะวันออก ไปทางนั้นจะถึงภาคอีสาน แถบกาฬสินธุ์",
    source: "คำนวณจากพิกัดกรุงเทพฯ (" + WIKI("Bangkok") + ")",
  },
  {
    id: "d-hanoi-s1000", category: "direction", level: 3, view: "asean",
    prompt: "จากกรุงฮานอย ไปทางทิศใต้ 1,000 กม. จะถึงตรงไหน",
    target: { kind: "point", at: dest(HANOI, 180, 1000) },
    knowledge: "ลงใต้จากฮานอย 1,000 กม. ราว 9 องศาละติจูด จะเลยพรมแดนเวียดนามเข้าไปในกัมพูชา",
    source: "คำนวณจากพิกัดฮานอย (" + WIKI("Hanoi") + ")",
  },
  {
    id: "d-kl-n1000", category: "direction", level: 3, view: "asean",
    prompt: "จากกัวลาลัมเปอร์ ไปทางทิศเหนือ 1,000 กม. จะถึงตรงไหน",
    target: { kind: "point", at: dest(KL, 0, 1000) },
    knowledge: "ขึ้นเหนือจากกัวลาลัมเปอร์ 1,000 กม. จะผ่านภาคใต้ของไทยไปถึงอ่าวไทยตอนบน",
    source: "คำนวณจากพิกัดกัวลาลัมเปอร์ (" + WIKI("Kuala Lumpur") + ")",
  },
  {
    id: "d-manila-w1000", category: "direction", level: 3, view: "asean",
    prompt: "จากกรุงมะนิลา ไปทางทิศตะวันตก 1,000 กม. จะถึงตรงไหน",
    target: { kind: "point", at: dest(MANILA, 270, 1000) },
    knowledge: "ทางตะวันตกของฟิลิปปินส์คือทะเลจีนใต้ 1,000 กม. ยังอยู่กลางทะเล ห่างชายฝั่งเวียดนาม",
    source: "คำนวณจากพิกัดมะนิลา (" + WIKI("Manila") + ")",
  },
  {
    id: "d-sg-e1500", category: "direction", level: 3, view: "asean",
    prompt: "จากสิงคโปร์ ไปทางทิศตะวันออก 1,500 กม. จะถึงตรงไหน",
    target: { kind: "point", at: dest(SINGAPORE, 90, 1500) },
    knowledge: "ไปทางตะวันออกตามแนวใกล้เส้นศูนย์สูตร 1,500 กม. จะข้ามเกาะบอร์เนียวไปถึงฝั่งตะวันออกของเกาะ",
    source: "คำนวณจากพิกัดสิงคโปร์ (" + WIKI("Singapore") + ")",
  },

  // 📍 หาสถานที่ (12)
  {
    id: "p-bangkok", category: "place", level: 1, view: "thailand", country: "THA",
    prompt: "ปักหมุดที่กรุงเทพมหานคร",
    target: { kind: "point", at: BKK },
    knowledge: "กรุงเทพฯ อยู่ราว 13.75°N 100.5°E บนที่ราบลุ่มแม่น้ำเจ้าพระยา ใกล้อ่าวไทย",
    source: WIKI("Bangkok"),
  },
  {
    id: "p-chiangmai", category: "place", level: 1, view: "thailand", country: "THA",
    prompt: "ปักหมุดที่จังหวัดเชียงใหม่",
    target: { kind: "point", at: [98.9853, 18.7883] },
    knowledge: "เชียงใหม่อยู่ในแอ่งที่ราบระหว่างภูเขาของภาคเหนือ มีแม่น้ำปิงไหลผ่าน",
    source: WIKI("Chiang Mai"),
  },
  {
    id: "p-phuket", category: "place", level: 1, view: "thailand", country: "THA",
    prompt: "ปักหมุดที่เกาะภูเก็ต",
    target: { kind: "point", at: [98.3923, 7.8804] },
    knowledge: "ภูเก็ตเป็นเกาะใหญ่ที่สุดของไทย อยู่ในทะเลอันดามันทางฝั่งตะวันตกของภาคใต้",
    source: WIKI("Phuket (city)"),
  },
  {
    id: "p-hanoi", category: "place", level: 1, view: "asean", country: "VNM",
    prompt: "ปักหมุดที่กรุงฮานอย เมืองหลวงของเวียดนาม",
    target: { kind: "point", at: HANOI },
    knowledge: "ฮานอยอยู่ทางเหนือของเวียดนาม บนที่ราบลุ่มแม่น้ำแดง",
    source: WIKI("Hanoi"),
  },
  {
    id: "p-jakarta", category: "place", level: 2, view: "asean", country: "IDN",
    prompt: "ปักหมุดที่กรุงจาการ์ตา เมืองหลวงของอินโดนีเซีย",
    target: { kind: "point", at: [106.8456, -6.2088] },
    knowledge: "จาการ์ตาอยู่บนชายฝั่งเหนือของเกาะชวา ใต้เส้นศูนย์สูตรราว 6 องศา",
    source: WIKI("Jakarta"),
  },
  {
    id: "p-manila", category: "place", level: 2, view: "asean", country: "PHL",
    prompt: "ปักหมุดที่กรุงมะนิลา เมืองหลวงของฟิลิปปินส์",
    target: { kind: "point", at: MANILA },
    knowledge: "มะนิลาอยู่บนเกาะลูซอน ริมอ่าวมะนิลา ฟิลิปปินส์มีเกาะมากกว่า 7,000 เกาะ",
    source: WIKI("Manila"),
  },
  {
    id: "p-kualalumpur", category: "place", level: 2, view: "asean", country: "MYS",
    prompt: "ปักหมุดที่กรุงกัวลาลัมเปอร์ เมืองหลวงของมาเลเซีย",
    target: { kind: "point", at: KL },
    knowledge: "กัวลาลัมเปอร์อยู่บนคาบสมุทรมลายู ทางฝั่งตะวันตก",
    source: WIKI("Kuala Lumpur"),
  },
  {
    id: "p-naypyidaw", category: "place", level: 3, view: "asean", country: "MMR",
    prompt: "ปักหมุดที่กรุงเนปิดอว์ เมืองหลวงของเมียนมา",
    target: { kind: "point", at: [96.1297, 19.7633] },
    knowledge: "เนปิดอว์เป็นเมืองหลวงใหม่ของเมียนมาตั้งแต่ปี 2548 อยู่กลางประเทศ ไม่ใช่ย่างกุ้ง",
    source: WIKI("Naypyidaw"),
  },
  {
    id: "p-bsb", category: "place", level: 3, view: "asean", country: "BRN",
    prompt: "ปักหมุดที่บันดาร์เสรีเบกาวัน เมืองหลวงของบรูไน",
    target: { kind: "point", at: [114.9398, 4.9031] },
    knowledge: "บรูไนเป็นประเทศเล็กบนชายฝั่งเหนือของเกาะบอร์เนียว ล้อมรอบด้วยมาเลเซีย",
    source: WIKI("Bandar Seri Begawan"),
  },
  {
    id: "p-inthanon", category: "place", level: 2, view: "thailand", country: "THA", relief: true,
    prompt: "ปักหมุดที่ดอยอินทนนท์ ยอดเขาสูงที่สุดของไทย",
    target: { kind: "point", at: [98.4867, 18.5883] },
    knowledge: "ดอยอินทนนท์สูงราว 2,565 เมตร อยู่ในจังหวัดเชียงใหม่ ภาคเหนือเป็นเขตภูเขาสูง",
    source: WIKI("Doi Inthanon"),
  },
  {
    id: "p-angkorwat", category: "place", level: 2, view: "asean", country: "KHM",
    prompt: "ปักหมุดที่นครวัด ประเทศกัมพูชา",
    target: { kind: "point", at: [103.867, 13.4125] },
    knowledge: "นครวัดอยู่ใกล้เมืองเสียมราฐ ทางเหนือของทะเลสาบเขมร (โตนเลสาบ)",
    source: WIKI("Angkor Wat"),
  },
  {
    id: "p-vientiane", category: "place", level: 2, view: "asean", country: "LAO",
    prompt: "ปักหมุดที่นครหลวงเวียงจันทน์ เมืองหลวงของลาว",
    target: { kind: "point", at: [102.6331, 17.9757] },
    knowledge: "เวียงจันทน์อยู่ริมแม่น้ำโขง ตรงข้ามจังหวัดหนองคาย ลาวเป็นประเทศเดียวในอาเซียนที่ไม่มีทางออกทะเล",
    source: WIKI("Vientiane"),
  },

  // 🏔️ ภูมิประเทศ (16)
  {
    id: "t-chaophraya", category: "terrain", level: 1, view: "thailand", relief: true,
    prompt: "ปักหมุดในที่ราบลุ่มแม่น้ำเจ้าพระยาตอนล่าง",
    target: { kind: "zone", polygons: [[[99.9, 15.8], [100.4, 15.8], [100.9, 14.8], [101.0, 14.0], [100.95, 13.5], [100.2, 13.4], [99.85, 13.8], [99.75, 14.5], [99.9, 15.2]]] },
    knowledge: "ตั้งแต่นครสวรรค์ลงมาถึงอ่าวไทยเป็นที่ราบดินตะกอนกว้าง จึงเป็นแหล่งปลูกข้าวสำคัญ",
    source: TRACED("Chao Phraya River"),
  },
  {
    id: "t-khorat", category: "terrain", level: 2, view: "thailand", relief: true,
    prompt: "ปักหมุดบนที่ราบสูงโคราช",
    target: { kind: "zone", polygons: [[[101.5, 17.6], [102.5, 18.0], [103.5, 18.3], [104.4, 17.6], [105.4, 16.0], [105.4, 15.1], [104.5, 14.4], [102.9, 14.3], [101.9, 14.3], [101.3, 15.0], [101.2, 16.3]]] },
    knowledge: "ที่ราบสูงโคราชคือภาคอีสาน ขอบด้านตะวันตกและใต้ยกตัวเป็นเทือกเขา พื้นที่เอียงลงสู่แม่น้ำโขง",
    source: TRACED("Khorat Plateau"),
  },
  {
    id: "t-gulf-thailand", category: "terrain", level: 1, view: "asean",
    prompt: "ปักหมุดในอ่าวไทย",
    target: { kind: "zone", polygons: [[[100.05, 12.6], [100.1, 13.3], [100.9, 13.4], [101.5, 12.6], [102.6, 12.0], [103.3, 10.5], [104.7, 10.4], [104.8, 8.6], [103.0, 7.5], [102.1, 6.3], [101.2, 6.9], [100.3, 8.0], [99.9, 9.3], [99.4, 10.4], [99.75, 11.5]]] },
    knowledge: "อ่าวไทยเป็นทะเลตื้นทางตะวันออกของไทย ล้อมด้วยไทย กัมพูชา เวียดนาม และมาเลเซีย",
    source: TRACED("Gulf of Thailand"),
  },
  {
    id: "t-andaman", category: "terrain", level: 1, view: "asean",
    prompt: "ปักหมุดในทะเลอันดามัน",
    target: { kind: "zone", polygons: [[[94.5, 15.5], [97.5, 16.3], [98.5, 14.0], [98.4, 9.5], [98.3, 7.9], [99.5, 6.8], [98.0, 5.6], [95.4, 5.8], [93.0, 7.0], [92.5, 10.0], [93.5, 13.5]]] },
    knowledge: "ทะเลอันดามันอยู่ทางตะวันตกของไทย เป็นส่วนหนึ่งของมหาสมุทรอินเดีย",
    source: TRACED("Andaman Sea"),
  },
  {
    id: "t-borneo", category: "terrain", level: 1, view: "asean", hideLabels: true,
    prompt: "ปักหมุดบนเกาะบอร์เนียว",
    target: { kind: "zone", polygons: [[[109.0, 1.5], [109.6, 2.1], [111.0, 1.8], [113.0, 3.2], [114.0, 4.6], [115.5, 5.1], [116.8, 7.0], [117.7, 6.3], [119.3, 5.3], [118.0, 4.3], [117.8, 2.0], [119.0, 1.0], [117.5, 0.0], [117.0, -1.5], [116.2, -3.5], [114.5, -3.6], [113.0, -3.2], [110.8, -3.0], [110.2, -1.8], [109.0, -0.5]]] },
    knowledge: "บอร์เนียวเป็นเกาะใหญ่อันดับ 3 ของโลก มี 3 ประเทศอยู่บนเกาะ คือ อินโดนีเซีย มาเลเซีย และบรูไน",
    source: TRACED("Borneo"),
  },
  {
    id: "t-sumatra", category: "terrain", level: 2, view: "asean", hideLabels: true,
    prompt: "ปักหมุดบนเกาะสุมาตรา",
    target: { kind: "zone", polygons: [[[95.2, 5.6], [97.5, 5.2], [98.8, 3.6], [100.5, 2.0], [101.5, 1.7], [103.7, 0.2], [104.6, -1.8], [106.0, -3.0], [105.9, -5.8], [104.6, -5.9], [102.3, -4.0], [100.9, -2.0], [99.2, 0.2], [98.6, 1.7], [97.0, 3.3], [95.3, 4.9]]] },
    knowledge: "สุมาตราเป็นเกาะยาวของอินโดนีเซีย เส้นศูนย์สูตรพาดผ่านกลางเกาะ มีภูเขาไฟเรียงตัวด้านตะวันตก",
    source: TRACED("Sumatra"),
  },
  {
    id: "t-java", category: "terrain", level: 2, view: "asean", hideLabels: true,
    prompt: "ปักหมุดบนเกาะชวา",
    target: { kind: "zone", polygons: [[[105.2, -6.7], [106.1, -5.9], [108.3, -6.2], [110.4, -6.9], [111.5, -6.6], [112.7, -6.9], [114.4, -7.7], [114.6, -8.6], [112.5, -8.4], [110.4, -8.1], [108.3, -7.8], [106.4, -7.4], [105.5, -6.9]]] },
    knowledge: "ชวาเป็นเกาะที่มีคนอยู่มากที่สุดในโลก ดินภูเขาไฟอุดมสมบูรณ์จึงทำนาได้ดี",
    source: TRACED("Java"),
  },
  {
    id: "t-luzon", category: "terrain", level: 2, view: "asean", hideLabels: true,
    prompt: "ปักหมุดบนเกาะลูซอน",
    target: { kind: "zone", polygons: [[[120.6, 18.5], [122.2, 18.5], [122.2, 17.0], [121.6, 15.9], [122.0, 14.1], [124.0, 13.0], [123.2, 12.9], [121.6, 13.8], [120.6, 14.2], [120.0, 15.0], [119.8, 16.2], [120.3, 16.6]]] },
    knowledge: "ลูซอนเป็นเกาะใหญ่ที่สุดของฟิลิปปินส์ อยู่ทางเหนือ เป็นที่ตั้งของกรุงมะนิลา",
    source: TRACED("Luzon"),
  },
  {
    id: "t-malay-peninsula", category: "terrain", level: 2, view: "asean",
    prompt: "ปักหมุดบนคาบสมุทรมลายู",
    target: { kind: "zone", polygons: [[[98.5, 10.5], [99.5, 10.5], [100.2, 8.4], [101.3, 6.9], [102.3, 6.1], [103.4, 4.8], [103.4, 2.8], [104.3, 1.4], [103.5, 1.3], [102.0, 2.3], [100.6, 3.9], [100.3, 5.5], [100.0, 6.5], [99.3, 7.4], [98.3, 8.2], [98.6, 9.5]]] },
    knowledge: "คาบสมุทรคือแผ่นดินที่มีน้ำล้อม 3 ด้าน คาบสมุทรมลายูรวมภาคใต้ของไทยและมาเลเซียตะวันตก",
    source: TRACED("Malay Peninsula"),
  },
  {
    id: "t-mekong-delta", category: "terrain", level: 2, view: "asean",
    prompt: "ปักหมุดที่สามเหลี่ยมปากแม่น้ำโขง",
    target: { kind: "zone", polygons: [[[104.8, 10.9], [106.0, 11.0], [106.8, 10.4], [106.6, 9.5], [105.4, 8.6], [104.8, 8.6], [104.8, 9.9]]] },
    knowledge: "แม่น้ำโขงแตกเป็นหลายสายก่อนลงทะเลที่เวียดนามใต้ ตะกอนทับถมเป็นที่ราบรูปสามเหลี่ยม",
    source: TRACED("Mekong Delta"),
  },
  {
    id: "t-tenasserim", category: "terrain", level: 3, view: "thailand", relief: true,
    prompt: "ปักหมุดบนเทือกเขาตะนาวศรี",
    target: { kind: "zone", polygons: [[[98.4, 16.0], [99.2, 15.7], [99.4, 13.0], [99.4, 11.0], [98.9, 10.0], [98.5, 10.2], [98.7, 12.5], [98.3, 14.3]]] },
    knowledge: "เทือกเขาตะนาวศรีทอดยาวเหนือ–ใต้ เป็นพรมแดนธรรมชาติระหว่างไทยกับเมียนมาทางตะวันตก",
    source: TRACED("Tenasserim Hills"),
  },
  {
    id: "t-annamite", category: "terrain", level: 3, view: "asean", relief: true,
    prompt: "ปักหมุดบนเทือกเขาอันนัม (เทือกเขาจวงเซิน)",
    target: { kind: "zone", polygons: [[[103.6, 19.8], [105.0, 19.5], [106.8, 17.0], [108.0, 15.5], [108.7, 13.0], [107.8, 11.6], [106.8, 12.5], [106.5, 14.5], [105.7, 16.5], [104.4, 18.2]]] },
    knowledge: "เทือกเขาอันนัมกั้นระหว่างลาวกับเวียดนาม ฝนที่ตกด้านตะวันออกไหลลงทะเลจีนใต้",
    source: TRACED("Annamite Range"),
  },
  {
    id: "t-shan", category: "terrain", level: 3, view: "asean", relief: true,
    prompt: "ปักหมุดบนที่ราบสูงฉาน",
    target: { kind: "zone", polygons: [[[96.2, 23.5], [98.5, 24.0], [99.6, 22.0], [100.2, 20.7], [99.0, 19.8], [97.6, 19.5], [96.5, 20.5], [96.3, 22.2]]] },
    knowledge: "ที่ราบสูงฉานอยู่ทางตะวันออกของเมียนมา ติดกับภาคเหนือของไทย มีแม่น้ำสาละวินไหลผ่าน",
    source: TRACED("Shan Hills"),
  },
  {
    id: "t-tonlesap", category: "terrain", level: 2, view: "asean",
    prompt: "ปักหมุดที่ทะเลสาบเขมร (โตนเลสาบ)",
    target: { kind: "zone", polygons: [[[103.6, 13.3], [104.4, 13.1], [104.6, 12.6], [104.3, 12.4], [103.7, 12.9]]] },
    knowledge: "โตนเลสาบเป็นทะเลสาบน้ำจืดใหญ่ที่สุดในอาเซียน ฤดูฝนน้ำโขงไหลย้อนเข้ามาจนทะเลสาบขยายหลายเท่า",
    source: TRACED("Tonlé Sap"),
  },
  {
    id: "t-south-china-sea", category: "terrain", level: 1, view: "asean",
    prompt: "ปักหมุดในทะเลจีนใต้",
    target: { kind: "zone", polygons: [[[107.4, 17.9], [110.5, 17.6], [111.5, 18.5], [111.5, 21.0], [117.0, 21.5], [120.3, 21.8], [120.3, 19.0], [119.7, 17.0], [119.6, 15.0], [119.4, 12.5], [118.2, 11.0], [117.0, 9.4], [116.0, 8.0], [115.5, 6.3], [114.3, 5.0], [113.2, 4.0], [111.5, 3.0], [109.8, 2.2], [107.5, 2.5], [105.0, 3.0], [104.6, 5.5], [105.2, 8.4], [106.8, 9.2], [107.4, 10.0], [108.4, 10.5], [109.3, 11.2], [109.7, 12.3], [109.7, 14.3], [109.2, 15.4], [108.6, 16.3], [107.8, 17.2]]] },
    knowledge: "ทะเลจีนใต้อยู่ระหว่างเวียดนาม ฟิลิปปินส์ และบอร์เนียว เป็นเส้นทางเดินเรือสำคัญของโลก",
    source: TRACED("South China Sea"),
  },
  {
    id: "t-irrawaddy", category: "terrain", level: 3, view: "asean", relief: true,
    prompt: "ปักหมุดที่ที่ราบปากแม่น้ำอิรวดี",
    target: { kind: "zone", polygons: [[[94.5, 18.8], [96.0, 19.0], [96.6, 17.0], [96.9, 16.0], [95.5, 15.7], [94.3, 16.0], [94.2, 17.5]]] },
    knowledge: "แม่น้ำอิรวดีไหลจากเหนือลงใต้ผ่านกลางเมียนมา ปากแม่น้ำเป็นที่ราบกว้าง ปลูกข้าวได้มาก",
    source: TRACED("Irrawaddy Delta"),
  },

  // 🌋 ภัยพิบัติ (8)
  {
    id: "h-tsunami-andaman", category: "disaster", level: 1, view: "thailand",
    prompt: "สึนามิปี 2547 ซัดชายฝั่งทะเลอันดามันของไทย ปักหมุดชายฝั่งที่ได้รับผลกระทบ",
    target: { kind: "zone", polygons: [[[98.6, 9.9], [98.9, 9.6], [98.5, 8.4], [99.3, 7.6], [99.9, 6.6], [99.7, 6.4], [99.0, 7.1], [98.2, 7.8], [98.2, 8.6], [98.3, 9.3]]] },
    knowledge: "ฝั่งอันดามันหันหน้าเข้าหาแนวรอยต่อแผ่นเปลือกโลกใกล้สุมาตรา คลื่นสึนามิจึงซัดถึงฝั่งนี้",
    source: TRACED("2004 Indian Ocean earthquake and tsunami"),
  },
  {
    id: "h-sumatra-trench", category: "disaster", level: 2, view: "asean",
    prompt: "แผ่นดินไหวรุนแรงเกิดบ่อยตามแนวรอยต่อแผ่นเปลือกโลกนอกชายฝั่งตะวันตกของสุมาตรา ปักหมุดแนวนั้น",
    target: { kind: "zone", polygons: [[[93.0, 7.0], [95.0, 6.5], [97.5, 2.0], [100.5, -2.0], [102.5, -5.0], [104.5, -7.0], [103.5, -7.5], [100.0, -4.0], [96.5, 0.5], [94.0, 3.5], [92.5, 6.0]]] },
    knowledge: "แผ่นเปลือกโลกมหาสมุทรอินเดียมุดลงใต้สุมาตราที่ร่องลึกซุนดา จึงเกิดแผ่นดินไหวและสึนามิ",
    source: TRACED("Sunda megathrust"),
  },
  {
    id: "h-merapi", category: "disaster", level: 3, view: "asean", country: "IDN", rings: [60, 200, 400],
    prompt: "ปักหมุดที่ภูเขาไฟเมราปี ภูเขาไฟที่ยังมีพลังบนเกาะชวา",
    target: { kind: "point", at: [110.4457, -7.5407] },
    knowledge: "อินโดนีเซียอยู่บนวงแหวนแห่งไฟ มีภูเขาไฟมีพลังมาก เมราปีปะทุบ่อยที่สุดลูกหนึ่ง",
    source: WIKI("Mount Merapi"),
  },
  {
    id: "h-pinatubo", category: "disaster", level: 3, view: "asean", country: "PHL", rings: [60, 200, 400],
    prompt: "ปักหมุดที่ภูเขาไฟปินาตูโบ ซึ่งปะทุครั้งใหญ่ปี 2534",
    target: { kind: "point", at: [120.35, 15.13] },
    knowledge: "ปินาตูโบอยู่บนเกาะลูซอน การปะทุปี 2534 พ่นเถ้าถ่านสูงจนอุณหภูมิโลกลดลงชั่วคราว",
    source: WIKI("Mount Pinatubo"),
  },
  {
    id: "h-typhoon-ph", category: "disaster", level: 2, view: "asean",
    prompt: "พายุไต้ฝุ่นจากมหาสมุทรแปซิฟิกพัดเข้าฟิลิปปินส์บ่อย ปักหมุดชายฝั่งที่รับพายุก่อน",
    target: { kind: "zone", polygons: [[[122.0, 18.5], [122.6, 17.0], [122.4, 15.5], [124.4, 13.8], [125.6, 11.5], [126.6, 8.0], [126.2, 6.5], [125.6, 7.5], [125.0, 10.5], [124.0, 12.6], [121.8, 14.5], [122.0, 16.0], [121.6, 18.4]]] },
    knowledge: "พายุไต้ฝุ่นเกิดเหนือทะเลอุ่นทางตะวันออก ชายฝั่งตะวันออกของฟิลิปปินส์จึงเจอพายุก่อน",
    source: TRACED("Typhoons in the Philippines"),
  },
  {
    id: "h-flood-2011", category: "disaster", level: 2, view: "thailand", country: "THA",
    prompt: "น้ำท่วมใหญ่ปี 2554 ท่วมโบราณสถานในจังหวัดพระนครศรีอยุธยา ปักหมุดที่อยุธยา",
    target: { kind: "point", at: [100.5689, 14.3532] },
    knowledge: "อยุธยาอยู่บนที่ราบต่ำที่แม่น้ำหลายสายมาบรรจบ น้ำจากภาคเหนือจึงไหลมาท่วมได้ง่าย",
    source: WIKI("Phra Nakhon Si Ayutthaya"),
  },
  {
    id: "h-landslide-north", category: "disaster", level: 1, view: "thailand", relief: true,
    prompt: "ดินถล่มและน้ำป่ามักเกิดในเขตภูเขาสูงชันช่วงฤดูฝน ปักหมุดภาคเหนือตอนบนของไทย",
    target: { kind: "zone", polygons: [[[97.6, 19.9], [98.3, 20.1], [99.6, 20.3], [100.5, 20.4], [101.2, 19.6], [101.0, 18.4], [100.0, 17.9], [99.0, 17.6], [98.0, 18.0], [97.5, 18.6]]] },
    knowledge: "ภาคเหนือมีภูเขาสูงชัน ฝนตกหนักนานๆ ดินอุ้มน้ำจนไหลลงมา ป่าไม้ช่วยยึดดินได้",
    source: TRACED("Northern Thailand"),
  },
  {
    id: "h-sagaing", category: "disaster", level: 3, view: "asean", relief: true,
    prompt: "รอยเลื่อนสะกายพาดผ่านกลางเมียนมาจากเหนือลงใต้ ปักหมุดบนแนวรอยเลื่อน",
    target: { kind: "zone", polygons: [[[95.6, 26.0], [96.3, 26.0], [96.4, 22.0], [96.6, 19.0], [96.5, 17.0], [96.0, 16.0], [95.6, 17.0], [95.8, 19.0], [95.7, 22.0]]] },
    knowledge: "แผ่นดินไหวขนาด 7.7 เมื่อมีนาคม 2568 เกิดบนรอยเลื่อนนี้ แรงสั่นรู้สึกได้ถึงกรุงเทพฯ",
    source: TRACED("Sagaing Fault"),
  },
];
