// Copied word for word from the "Sanzari Tourism - Bhuj" listing on Google Maps.
// Do not edit a review's words. To update: open the listing, sort by Newest, and add new ones here.
// Only reviews with written words show on the site; star-only ones may stay in this list.

export type GoogleReview = {
  id: string;
  name: string;
  /** Line under the name on Maps, e.g. "Local Guide · 25 reviews". */
  meta?: string;
  /** Profile photo from Maps, saved in public/images/reviews. */
  photo?: string;
  rating: number;
  /** When the review was posted: YYYY-MM-DD, or a full ISO time for very recent ones. Approximate, worked back from Maps ("3 days ago"). */
  date: string;
  text?: string;
  /** Pictures the guest added to the review: files in public/images/reviews/photos (<name>.webp + <name>-s.webp). */
  images?: string[];
  translated?: boolean;
  reply?: string;
};

export const GOOGLE_PLACE = {
  name: 'Sanzari Tourism - Bhuj',
  category: 'Tour operator',
  rating: 4.8,
  total: 13,
  mapsUrl: 'https://www.google.com/maps?cid=5718917710454080771',
  writeReviewUrl: 'https://www.google.com/maps?cid=5718917710454080771',
};

export const GOOGLE_REVIEWS: GoogleReview[] = [
  {"id": "sumera-sherji", "photo": "/images/reviews/sumera-sherji.webp", "name": "Sumera Sherji", "meta": "1 photo", "rating": 5, "date": "2026-12-24T12:30:00Z", "text": "From the beautiful arrangements to the warm hospitality smooth travel experience, everything was just perfect", "images": ["sumera-sherji-1"]},
  {"id": "notiyar-shahid", "photo": "/images/reviews/notiyar-shahid.webp", "name": "NOTIYAR SHAHID", "meta": "Local Guide · 13 reviews · 3 photos", "rating": 5, "date": "2026-12-24T12:00:00Z", "text": "Very good experience and very good knowledge of guide highly appreciated."},
  {"id": "kazi-ezaz", "photo": "/images/reviews/kazi-ezaz.webp", "name": "Kazi Ezaz", "meta": "Local Guide · 6 reviews · 49 photos", "rating": 5, "date": "2026-12-24T11:45:00Z", "text": "We had an absolutely wonderful experience with Sanzari Tourism during our Kashmir trip! ❤️\nMy wife and I travelled to Kashmir, and the entire experience was truly memorable. From planning to exploring the beautiful destinations, everything was well organised and comfortable.\nA special thanks to Mr. Rizvan Khalifa (Owner of Sanzari Tourism) for his excellent support, guidance and hospitality. His professionalism, friendly approach and dedication made our trip smooth, enjoyable and stress-free.\nKashmir is truly heaven on earth, and travelling with the right team made our experience even more special.\nWe genuinely appreciate the efforts of the entire team and would highly recommend Sanzari Tourism to anyone planning a Kashmir trip, especially couples and families.\nThank you, Rizvan bhai, for giving us beautiful memories that we will cherish forever! ❤️\nHighly recommended! 5/5 stars. ⭐⭐⭐⭐⭐", "images": ["kazi-ezaz-4", "kazi-ezaz-1", "kazi-ezaz-3", "kazi-ezaz-5", "kazi-ezaz-2", "kazi-ezaz-6", "kazi-ezaz-7", "kazi-ezaz-8", "kazi-ezaz-9", "kazi-ezaz-10", "kazi-ezaz-11", "kazi-ezaz-12"]},
  {"id": "ahmed-qureshi", "photo": "/images/reviews/ahmed-qureshi.webp", "name": "Ahmed Qureshi", "rating": 5, "date": "2026-12-24T10:40:00Z", "text": "🌟 Amazing Kashmir Trip! 🏔️❤️\n\nBrother, it was an absolute pleasure travelling with you! We had a wonderful time exploring Kashmir and creating unforgettable memories.\n\nSpecial thanks for your excellent support, proper guidance, and hospitality. You guided us like a true professional and always made us feel comfortable.\n\n🏔️ Sonmarg & Gulmarg\n🚣 Dal Lake & Shikara Ride\n🌄 Beautiful Pahalgam\n🏨 Excellent Hotels\n🚗 Comfortable Transportation & Travel Arrangements\n\nEverything was perfectly managed, and the entire experience was smooth and memorable.\n\nHighly recommended to anyone planning a Kashmir trip! ⭐⭐⭐⭐⭐\n\nThank you once again, brother. Had a fantastic time with you! ❤️🤝"},
  {"id": "rj-turk", "photo": "/images/reviews/rj-turk.webp", "name": "Rj Turk", "rating": 5, "date": "2026-12-24T11:30:00Z"},
  {"id": "hanif-khatri", "photo": "/images/reviews/hanif-khatri.webp", "name": "Hanif Khatri", "meta": "2 reviews", "rating": 5, "date": "2026-12-23"},
  {"id": "zainul-turiya", "photo": "/images/reviews/zainul-turiya.webp", "name": "zainul turiya", "meta": "1 review", "rating": 5, "date": "2026-12-22", "text": "Vary excellent 👍"},
  {"id": "arman-s", "photo": "/images/reviews/arman-s.webp", "name": "Arman S", "meta": "1 review", "rating": 5, "date": "2026-12-21", "text": "Sanzari tourism best and best service fully help  full Rizwan bhai  thank you so much  Guide  👍🏻👍🏻please visit sanzari tourism"},
  {"id": "ruby", "photo": "/images/reviews/ruby.webp", "name": "Ruby", "meta": "Local Guide · 9 reviews · 5 photos", "rating": 5, "date": "2026-12-21", "text": "Amazing tour from start to finish. and our guide made every stop memorable."},
  {"id": "siya-agariya", "photo": "/images/reviews/siya-agariya.webp", "name": "Siya Agariya", "meta": "1 review", "rating": 5, "date": "2026-11-24", "text": "We had an amazing experience with this tour! Everything was perfectly organized, the destinations were breathtaking, and the hospitality was exceptional. The food was delicious and added an extra touch to our wonderful experience. The entire journey was smooth, comfortable, and filled with beautiful memories. Thank you for making our trip truly unforgettable. Highly recommended! ❤️✨"},
  {"id": "sehjad-notiyar", "photo": "/images/reviews/sehjad-notiyar.webp", "name": "SEHJAD NOTIYAR", "meta": "2 reviews · 2 photos", "rating": 3, "date": "2026-08-02"},
];
