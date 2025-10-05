
'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { addPackage, updatePackage, Package } from '@/lib/firebase/packages';
import { Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { Separator } from '../ui/separator';
import { cn } from '@/lib/utils';
import { transformGoogleDriveUrl } from '@/lib/utils';

const formSchema = z.object({
  name: z.string().min(3, { message: 'Package name is required.' }),
  subtitle: z.string().min(3, { message: 'Subtitle is required.' }),
  duration: z.string().min(3, { message: 'Duration is required.' }),
  groupSize: z.string().min(1, { message: 'Group size is required.' }),
  price: z.string().min(1, { message: 'Price is required.' }),
  image: z.string().url({ message: 'A valid image URL is required.' }),
  offer: z.string().optional(),
  about: z.string().min(10, { message: 'About section is required.' }),
  specialNote: z.string().optional(),
  itinerary: z.array(z.object({
    day: z.coerce.number().min(1),
    title: z.string().min(3),
    details: z.string().min(5),
  })).min(1, { message: 'At least one itinerary item is required.' }),
  gallery: z.array(z.object({ url: z.string().url() })).min(1, { message: 'At least one gallery image is required.' }),
  inclusions: z.array(z.object({ item: z.string().min(3) })).min(1, { message: 'At least one inclusion is required.' }),
  exclusions: z.array(z.object({ item: z.string().min(3) })).min(1, { message: 'At least one exclusion is required.' }),
});

type FormData = z.infer<typeof formSchema>;

const step1Fields: (keyof FormData)[] = ['name', 'subtitle', 'duration', 'groupSize', 'price', 'image', 'offer'];
const step2Fields: (keyof FormData)[] = ['about', 'itinerary', 'specialNote'];
const step3Fields: (keyof FormData)[] = ['gallery', 'inclusions', 'exclusions'];

interface PackageFormProps {
    initialData?: Package;
    onSave: () => void;
}

const DynamicFieldArray = ({ control, name, label, buttonText, placeholder }: any) => {
    const { fields, append, remove } = useFieldArray({ control, name });
    const keyName = name === 'gallery' ? 'url' : 'item';

    return (
        <div className="space-y-4 rounded-lg border p-4">
            <h3 className="text-lg font-medium">{label}</h3>
            <div className="max-h-60 overflow-y-auto pr-2 space-y-3">
                {fields.map((field, index) => (
                    <FormField
                        key={field.id}
                        control={control}
                        name={`${name}.${index}.${keyName}`}
                        render={({ field }) => (
                            <FormItem>
                                <div className="flex items-center gap-2">
                                    <FormControl>
                                        <Input placeholder={`${placeholder} ${index + 1}`} {...field} />
                                    </FormControl>
                                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                </div>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                ))}
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={() => append({ [keyName]: '' })}>
                <PlusCircle className="mr-2 h-4 w-4" /> {buttonText}
            </Button>
        </div>
    );
};

const StepIndicator = ({ currentStep }: { currentStep: number }) => {
    const steps = [1, 2, 3];
    return (
        <div className="flex items-center justify-center gap-4 mb-4 sticky top-0 bg-background/95 backdrop-blur-sm z-10 py-3">
            {steps.map((step, index) => (
                <React.Fragment key={step}>
                    <div className="flex flex-col items-center gap-1">
                        <div
                            className={cn(
                                'w-8 h-8 rounded-full flex items-center justify-center font-bold transition-all',
                                currentStep === step
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-muted-foreground',
                                currentStep > step && 'bg-green-500 text-white'
                            )}
                        >
                            {currentStep > step ? '✓' : step}
                        </div>
                         <p className={cn("text-xs font-medium", currentStep === step ? 'text-primary' : 'text-muted-foreground')}>{`Step ${step}`}</p>
                    </div>
                    {index < steps.length - 1 && <div className="flex-1 h-0.5 bg-border mt-[-1rem]"></div>}
                </React.Fragment>
            ))}
        </div>
    );
};


export default function PackageForm({ initialData, onSave }: PackageFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [currentStep, setCurrentStep] = React.useState(1);
  
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || '',
      subtitle: initialData?.subtitle || '',
      duration: initialData?.duration || '',
      groupSize: initialData?.groupSize || '',
      price: initialData?.price ? String(initialData.price).replace(/₹/g, '').trim() : '',
      image: initialData?.image || '',
      offer: initialData?.offer || '',
      about: initialData?.about || '',
      specialNote: initialData?.specialNote || 'Customisation available. Rates may vary as per season and availability.',
      itinerary: initialData?.itinerary || [],
      gallery: initialData?.gallery.map(url => ({ url })) || [],
      inclusions: initialData?.inclusions.map(item => ({ item })) || [],
      exclusions: initialData?.exclusions.map(item => ({ item })) || [],
    },
  });

  const { fields: itineraryFields, append: appendItinerary, remove: removeItinerary } = useFieldArray({ control: form.control, name: "itinerary" });

  const handleNext = async () => {
    const fieldsToValidate = currentStep === 1 ? step1Fields : step2Fields;
    const isValid = await form.trigger(fieldsToValidate as any);
    if (isValid) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => prev - 1);
  };

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
      const packageData = {
          ...values,
          price: `₹${values.price}`,
          image: transformGoogleDriveUrl(values.image),
          gallery: values.gallery.map(g => transformGoogleDriveUrl(g.url)),
          inclusions: values.inclusions.map(i => i.item),
          exclusions: values.exclusions.map(e => e.item),
      };

      if (initialData?.id) {
        await updatePackage(initialData.id, packageData);
        toast({ title: 'Package Updated!', description: 'The package has been successfully updated.' });
      } else {
        await addPackage(packageData);
        toast({ title: 'Package Added!', description: 'The new package has been created.' });
      }
      onSave();
    } catch (error) {
      console.error('Failed to save package:', error);
      toast({ title: 'Error', description: 'Failed to save package. Please try again.', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-full">
        
        <StepIndicator currentStep={currentStep} />
        
        <div className="flex-1 overflow-y-auto px-1 -mx-1 pr-3 -mr-3 space-y-4 py-2">
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="name" render={({ field }) => ( <FormItem><FormLabel>Package Name</FormLabel><FormControl><Input placeholder="e.g., Kashmir Paradise" {...field} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="subtitle" render={({ field }) => ( <FormItem><FormLabel>Subtitle</FormLabel><FormControl><Input placeholder="e.g., A week in heaven" {...field} /></FormControl><FormMessage /></FormItem> )} />
                </div>
                <div className="grid md:grid-cols-3 gap-4">
                    <FormField control={form.control} name="duration" render={({ field }) => ( <FormItem><FormLabel>Duration</FormLabel><FormControl><Input placeholder="e.g., 5N / 6D" {...field} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField control={form.control} name="groupSize" render={({ field }) => ( <FormItem><FormLabel>Group Size</FormLabel><FormControl><Input placeholder="e.g., Min. 4" {...field} /></FormControl><FormMessage /></FormItem> )} />
                    <FormField
                      control={form.control}
                      name="price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Price</FormLabel>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground">
                              ₹
                            </span>
                            <FormControl>
                              <Input placeholder="13,499" className="pl-7" {...field} />
                            </FormControl>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                </div>
                <FormField control={form.control} name="image" render={({ field }) => ( <FormItem><FormLabel>Main Image URL</FormLabel><FormControl><Input type="url" placeholder="https://example.com/main_image.jpg" {...field} /></FormControl><FormMessage /></FormItem> )} />
                <FormField control={form.control} name="offer" render={({ field }) => ( <FormItem><FormLabel>Offer Text (Optional)</FormLabel><FormControl><Input placeholder="e.g., 20% OFF, Valid till..." {...field} /></FormControl><FormMessage /></FormItem> )} />
              </div>
            )}

            {currentStep === 2 && (
                <div className="space-y-4">
                    <FormField control={form.control} name="about" render={({ field }) => ( <FormItem><FormLabel>About the Tour</FormLabel><FormControl><Textarea placeholder="Describe the tour package..." {...field} rows={5} /></FormControl><FormMessage /></FormItem> )} />
                    
                    <div className="space-y-4 rounded-lg border p-4">
                         <h3 className="text-lg font-medium">Itinerary</h3>
                         <div className="max-h-60 overflow-y-auto pr-2 space-y-3">
                         {itineraryFields.map((field, index) => (
                            <div key={field.id} className="space-y-3 rounded-md border p-3 relative">
                                <Button type="button" variant="ghost" size="icon" className="absolute top-2 right-2" onClick={() => removeItinerary(index)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                                 <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                    <FormField control={form.control} name={`itinerary.${index}.day`} render={({ field }) => (<FormItem><FormLabel>Day</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                    <div className="md:col-span-3">
                                        <FormField control={form.control} name={`itinerary.${index}.title`} render={({ field }) => (<FormItem><FormLabel>Title</FormLabel><FormControl><Input placeholder="e.g., Arrival in Srinagar" {...field} /></FormControl><FormMessage /></FormItem>)} />
                                    </div>
                                </div>
                                <FormField control={form.control} name={`itinerary.${index}.details`} render={({ field }) => (<FormItem><FormLabel>Details</FormLabel><FormControl><Textarea placeholder="Describe the plan for the day..." {...field} /></FormControl><FormMessage /></FormItem>)} />
                            </div>
                         ))}
                         </div>
                         <Button type="button" variant="secondary" size="sm" onClick={() => appendItinerary({ day: itineraryFields.length + 1, title: '', details: '' })}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add Day to Itinerary
                        </Button>
                    </div>

                    <FormField control={form.control} name="specialNote" render={({ field }) => ( <FormItem><FormLabel>Special Note</FormLabel><FormControl><Textarea placeholder="e.g., Customisation available..." {...field} rows={3} /></FormControl><FormMessage /></FormItem> )} />
                </div>
            )}

            {currentStep === 3 && (
                <div className="space-y-4">
                    <DynamicFieldArray control={form.control} name="gallery" label="Image Gallery" buttonText="Add Image URL" placeholder="Image URL" />
                    <div className="grid md:grid-cols-2 gap-4">
                        <DynamicFieldArray control={form.control} name="inclusions" label="Inclusions" buttonText="Add Inclusion" placeholder="Inclusion Item" />
                        <DynamicFieldArray control={form.control} name="exclusions" label="Exclusions" buttonText="Add Exclusion" placeholder="Exclusion Item" />
                    </div>
                </div>
            )}
        </div>
        <div className="mt-6 flex justify-between sticky bottom-0 bg-background/95 backdrop-blur-sm z-10 pt-4">
          {currentStep > 1 ? (
            <Button type="button" variant="outline" onClick={handlePrevious}>
              Previous
            </Button>
          ) : <div />}
          {currentStep < 3 ? (
            <Button type="button" onClick={handleNext}>
              Next
            </Button>
          ) : (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (initialData ? 'Save Changes' : 'Add Package')}
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
}
