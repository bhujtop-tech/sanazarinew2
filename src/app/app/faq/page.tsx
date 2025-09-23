
'use client';

import AppHeader from '@/components/app-header';
import AppBottomNavigation from '@/components/app-bottom-navigation';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const faqData = [
  {
    question: 'How do I book a tour package?',
    answer:
      'You can book a tour package by clicking on the "View More" button on any package, and then clicking "Book Now". This will take you to WhatsApp where you can confirm your booking with our team. You can also request a custom package from the home screen.',
  },
  {
    question: 'What are the payment options available?',
    answer:
      'We accept various payment methods including UPI (Google Pay, PhonePe, Paytm), Bank Transfer (NEFT/RTGS/IMPS), and cash payments at our office. Our team will provide you with the details upon booking confirmation.',
  },
  {
    question: 'Can I customize a tour package?',
    answer:
      'Yes, absolutely! We specialize in creating custom packages. Please use the "New Package" option on the home screen to submit your requirements, and our team will design a personalized itinerary for you.',
  },
  {
    question: 'What is your cancellation policy?',
    answer:
      'Our cancellation policy varies depending on the package and the time of cancellation. Generally, a percentage of the total amount is charged as a cancellation fee. Please ask our team for the specific cancellation policy for your tour at the time of booking.',
  },
  {
    question: 'What is included in the tour price?',
    answer:
      'Inclusions are listed in the details of each package. Typically, they include accommodation, transportation for sightseeing, breakfast, and dinner (MAP plan). Exclusions like flight tickets, entry fees, and personal expenses are also clearly mentioned.',
  },
   {
    question: 'Do you provide travel insurance?',
    answer:
      'Travel insurance is not included in our standard packages. However, we highly recommend getting one. We can assist you in purchasing travel insurance from our trusted partners at an additional cost.',
  },
  {
    question: 'How do I book a cab or bus?',
    answer:
      'You can book a cab or bus from the "Quick Actions" section on the app\'s home screen. Simply fill in the required details in the form, and our team will get in touch with you via WhatsApp to confirm the booking.',
  },
];

export default function FaqPage() {
  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AppHeader />
      <main className="flex-1 p-4 md:p-6">
        <Card className="w-full max-w-3xl mx-auto shadow-lg rounded-2xl">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold tracking-tighter sm:text-4xl">
              Frequently Asked Questions
            </CardTitle>
            <CardDescription className="max-w-[900px] mx-auto text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
              Find answers to common questions about our services and packages.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {faqData.map((faq, index) => (
                <AccordionItem value={`item-${index}`} key={index} className="px-1">
                  <AccordionTrigger className="text-left text-base font-semibold hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pt-1 pb-4">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </main>
      <AppBottomNavigation />
    </div>
  );
}
