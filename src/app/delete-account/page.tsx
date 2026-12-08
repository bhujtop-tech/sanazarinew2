const WA = 'https://wa.me/916355135992?text=' + encodeURIComponent('Please delete my Sanzari Tourism data. My mobile number: ');

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-white text-[#1d2420]">
      <div className="mx-auto max-w-2xl px-5 py-12">
        <p className="text-sm font-semibold text-[#0B7A3E]">Sanzari Tourism app</p>
        <h1 className="mt-1 text-3xl font-bold">Delete your account and data</h1>
        <p className="mt-4 leading-relaxed text-gray-700">
          To delete your data from the Sanzari Tourism app (My Trip details, enquiries, cab bookings, or a cab driver account with its photo and documents):
        </p>
        <ol className="mt-4 list-decimal space-y-2 pl-6 text-gray-700">
          <li>Send us a WhatsApp message at +91 63551 35992 from the mobile number you used in the app.</li>
          <li>Write &quot;Delete my data&quot; and say if you are a passenger or a cab driver.</li>
          <li>We confirm and delete it within 7 working days.</li>
        </ol>
        <a href={WA} className="mt-6 inline-block rounded-full bg-[#0B7A3E] px-6 py-3 font-semibold text-white">Request deletion on WhatsApp</a>
        <h2 className="mt-10 text-lg font-semibold">What is deleted</h2>
        <p className="mt-2 leading-relaxed text-gray-700">Your name, mobile number, trip details, ticket files, cab bookings, driver profile, photo, documents and location history.</p>
        <h2 className="mt-6 text-lg font-semibold">What we may keep</h2>
        <p className="mt-2 leading-relaxed text-gray-700">Payment and invoice records that the law requires us to keep for accounting, for up to 8 years. These are not used for anything else.</p>
      </div>
    </main>
  );
}
