'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { addProduct, updateProduct, Product, DEFAULT_CATEGORIES } from '@/lib/firebase/shop';
import { Loader2, Sparkles, Coins, Eye, ArrowLeft, ArrowRight, Check, Image as ImageIcon, ChevronDown, CheckCircle2 } from 'lucide-react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { transformGoogleDriveUrl } from '@/lib/utils';

const formSchema = z.object({
  name: z.string().min(3, { message: 'Product name must be at least 3 characters.' }),
  description: z.string().min(10, { message: 'Description must be at least 10 characters.' }),
  imageUrl: z.string().url({ message: 'Please enter a valid image URL.' }),
  price: z.preprocess((val) => Number(val), z.number().min(0, { message: 'Price must be a positive number.' })),
  quantity: z.preprocess((val) => Number(val), z.number().int().min(0, { message: 'Quantity must be at least 0.' })),
  weight: z.preprocess((val) => val === '' || val === undefined || val === null ? undefined : Number(val), z.number().min(0).optional()),
  unit: z.string().optional(),
  tag: z.string().optional(),
  category: z.string().min(2, { message: 'Please specify a category.' }),
  isFeatured: z.boolean().default(false),
});

type FormData = z.infer<typeof formSchema>;

interface ProductFormProps {
    initialData?: Product;
    onSave: () => void;
}

export default function ProductForm({ initialData, onSave }: ProductFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [categories, setCategories] = React.useState<string[]>(DEFAULT_CATEGORIES);
  const [currentStep, setCurrentStep] = React.useState(0);

  React.useEffect(() => {
    const categoriesCollection = collection(db, 'shopCategories');
    const q = query(categoriesCollection, orderBy('name', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const dbCategories = snapshot.docs.map(doc => doc.data().name as string);
        const uniqueCategories = Array.from(new Set([...dbCategories, ...DEFAULT_CATEGORIES]));
        setCategories(uniqueCategories);
      } else {
        setCategories(DEFAULT_CATEGORIES);
      }
    }, (error) => {
      console.error("Error fetching categories in product form: ", error);
    });

    return () => unsubscribe();
  }, []);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
      imageUrl: initialData?.imageUrl || '',
      price: initialData?.price || 0,
      quantity: initialData?.quantity || 10,
      weight: initialData?.weight,
      unit: initialData?.unit || '',
      tag: initialData?.tag || '',
      category: initialData?.category || '',
      isFeatured: initialData?.isFeatured || false,
    },
  });

  const steps = [
    { id: 1, label: 'Identity', icon: Sparkles },
    { id: 2, label: 'Specs & Qty', icon: Coins },
    { id: 3, label: 'Review & Go', icon: Eye }
  ];

  const handleNext = async () => {
    let fieldsToValidate: Array<keyof FormData> = [];
    if (currentStep === 0) {
      fieldsToValidate = ['name', 'category', 'imageUrl'];
    } else if (currentStep === 1) {
      fieldsToValidate = ['price', 'quantity', 'weight', 'unit', 'tag'];
    }

    const isValid = await form.trigger(fieldsToValidate);
    if (isValid) {
      setCurrentStep((prev) => Math.min(prev + 1, 2));
    } else {
      toast({
        title: 'Complete Current Step',
        description: 'Please fix validation errors before moving forward.',
        variant: 'destructive',
      });
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    try {
      if (initialData?.id) {
          await updateProduct(initialData.id, values);
           toast({
                title: 'Product Updated!',
                description: `"${values.name}" has been successfully updated.`,
           });
      } else {
          await addProduct(values);
          toast({
            title: 'Product Added!',
            description: `"${values.name}" is now live in the shop.`,
          });
      }
      onSave();
      form.reset();
    } catch (error) {
      toast({
        title: 'Error Saving',
        description: 'Failed to sync with database. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
     <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5 py-4 max-h-[85vh] overflow-y-auto px-1 select-none">
          
          {/* iOS Style Custom Progress Steps Indicator */}
          <div className="flex items-center justify-between px-3 pb-4 border-b border-slate-100">
            {steps.map((s, index) => {
              const Icon = s.icon;
              const isActive = index === currentStep;
              const isCompleted = index < currentStep;

              return (
                <React.Fragment key={s.id}>
                  <div className="flex flex-col items-center gap-1.5 flex-1 max-w-[100px]">
                    <div 
                      onClick={async () => {
                        if (index < currentStep) {
                          setCurrentStep(index);
                        } else if (index > currentStep) {
                          // Validate active step first before jumping ahead
                          let fieldsToValidate: Array<keyof FormData> = [];
                          if (currentStep === 0) fieldsToValidate = ['name', 'category', 'imageUrl'];
                          else if (currentStep === 1) fieldsToValidate = ['price', 'quantity', 'weight', 'unit', 'tag'];
                          const isValid = await form.trigger(fieldsToValidate);
                          if (isValid && (currentStep === 0 || index === 2)) {
                            setCurrentStep(index);
                          }
                        }
                      }}
                      className={`h-9 w-9 rounded-2xl flex items-center justify-center border transition-all duration-300 cursor-pointer ${
                        isActive 
                        ? 'bg-emerald-800 border-emerald-800 text-white shadow-md shadow-emerald-800/20 scale-110 ring-4 ring-emerald-50' 
                        : isCompleted
                        ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                    >
                      {isCompleted ? <Check className="w-4 h-4 stroke-[3px]" /> : <Icon className="w-4.5 h-4.5" />}
                    </div>
                    <span className={`text-[9px] font-black uppercase tracking-wider ${isActive ? 'text-emerald-800 font-extrabold' : 'text-slate-400'}`}>
                      {s.label}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`h-[2px] flex-1 max-w-[60px] mx-1 rounded-full transition-all duration-500 ${isCompleted ? 'bg-emerald-600' : 'bg-slate-100'}`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* STEP 1: IDENTITY & LIVE MEDIA */}
          {currentStep === 0 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-200">
              
              {/* Product Name */}
              <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                      <FormItem className="space-y-1">
                      <FormLabel className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 pl-1">Product Name</FormLabel>
                      <FormControl>
                          <Input 
                            placeholder="e.g., Pure Kashmiri Saffron" 
                            {...field} 
                            className="h-11 rounded-xl bg-slate-50 border-none placeholder:text-slate-300 font-semibold"
                          />
                      </FormControl>
                      <FormMessage className="text-[10px] font-bold text-red-500" />
                      </FormItem>
                  )}
              />

              {/* Category */}
              <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                      <FormItem className="space-y-1">
                      <FormLabel className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 pl-1">Category</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <select 
                            {...field}
                            className="flex h-11 w-full rounded-xl border-none bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 outline-none ring-offset-background placeholder:text-slate-300 focus-visible:ring-2 focus-visible:ring-emerald-700/20 appearance-none cursor-pointer"
                          >
                            <option value="">Select Category</option>
                            {categories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </FormControl>
                      <FormMessage className="text-[10px] font-bold text-red-500" />
                      </FormItem>
                  )}
              />

              {/* Image URL & Thumbnail Preview */}
              <div className="flex gap-3 items-end">
                <div className="flex-1">
                  <FormField
                      control={form.control}
                      name="imageUrl"
                      render={({ field }) => (
                          <FormItem className="space-y-1">
                          <FormLabel className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 pl-1">Image URL (Google Drive / Direct link)</FormLabel>
                          <FormControl>
                              <Input 
                                placeholder="https://example.com/image.png" 
                                {...field} 
                                className="h-11 rounded-xl bg-slate-50 border-none placeholder:text-slate-300 font-semibold"
                              />
                          </FormControl>
                          <FormMessage className="text-[10px] font-bold text-red-500" />
                          </FormItem>
                      )}
                  />
                </div>
                
                {/* Visual live media block */}
                <div className="h-11 w-11 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 overflow-hidden relative shadow-inner">
                  {form.watch('imageUrl') && form.watch('imageUrl').startsWith('http') ? (
                    <img 
                      src={transformGoogleDriveUrl(form.watch('imageUrl'))} 
                      alt="Thumbnail preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // fallback if error loading preview
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-slate-300" />
                  )}
                </div>
              </div>

              {/* iOS Style Custom Toggle slider for Feature Product Slider */}
              <FormField
                  control={form.control}
                  name="isFeatured"
                  render={({ field }) => (
                      <FormItem className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 bg-slate-50/40 mt-1 select-none">
                          <div className="space-y-0.5">
                              <FormLabel className="text-xs font-black text-slate-800 cursor-pointer">Feature Product Slider</FormLabel>
                              <p className="text-[10px] text-slate-400 font-semibold leading-none">Highlight this product in top carousels.</p>
                          </div>
                          <FormControl>
                              <button
                                type="button"
                                onClick={() => field.onChange(!field.value)}
                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${field.value ? 'bg-emerald-800' : 'bg-slate-200'}`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${field.value ? 'translate-x-5' : 'translate-x-0'}`}
                                />
                              </button>
                          </FormControl>
                      </FormItem>
                  )}
              />

            </div>
          )}

          {/* STEP 2: SPECS, PRICING & INVENTORY */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-200">
              
              <div className="grid grid-cols-2 gap-3">
                {/* Price */}
                <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                        <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 pl-1">Price (₹)</FormLabel>
                        <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              placeholder="e.g., 350" 
                              {...field} 
                              className="h-11 rounded-xl bg-slate-50 border-none placeholder:text-slate-300 font-semibold"
                            />
                        </FormControl>
                        <FormMessage className="text-[10px] font-bold text-red-500" />
                        </FormItem>
                    )}
                />

                {/* Quantity */}
                <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                        <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 pl-1">Initial Qty</FormLabel>
                        <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              placeholder="e.g., 10" 
                              {...field} 
                              className="h-11 rounded-xl bg-slate-50 border-none placeholder:text-slate-300 font-semibold"
                            />
                        </FormControl>
                        <FormMessage className="text-[10px] font-bold text-red-500" />
                        </FormItem>
                    )}
                />
              </div>

              {/* Weight/Size Value and Unit of Measure */}
              <div className="grid grid-cols-2 gap-3">
                <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                        <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 pl-1">Weight / Size</FormLabel>
                        <FormControl>
                            <Input 
                              type="number" 
                              min="0" 
                              step="any" 
                              placeholder="e.g., 250, 1" 
                              {...field} 
                              value={field.value ?? ''} 
                              className="h-11 rounded-xl bg-slate-50 border-none placeholder:text-slate-300 font-semibold"
                            />
                        </FormControl>
                        <FormMessage className="text-[10px] font-bold text-red-500" />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="unit"
                    render={({ field }) => (
                        <FormItem className="space-y-1">
                        <FormLabel className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 pl-1">Unit</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <select 
                              {...field}
                              className="flex h-11 w-full rounded-xl border-none bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 outline-none ring-offset-background placeholder:text-slate-300 focus-visible:ring-2 focus-visible:ring-emerald-700/20 appearance-none cursor-pointer"
                            >
                              <option value="">None (No unit)</option>
                              <option value="Grams">Grams (g)</option>
                              <option value="Kilo">Kilo (kg)</option>
                              <option value="Pieces">Pieces (pcs)</option>
                              <option value="Liters">Liters (L)</option>
                              <option value="Box">Box</option>
                              <option value="Packet">Packet</option>
                            </select>
                            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </FormControl>
                        <FormMessage className="text-[10px] font-bold text-red-500" />
                        </FormItem>
                    )}
                />
              </div>

              {/* Dynamic Badge Tags */}
              <FormField
                  control={form.control}
                  name="tag"
                  render={({ field }) => (
                      <FormItem className="space-y-1">
                      <FormLabel className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 pl-1">Badge Tag</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <select 
                            {...field}
                            className="flex h-11 w-full rounded-xl border-none bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 outline-none ring-offset-background placeholder:text-slate-300 focus-visible:ring-2 focus-visible:ring-emerald-700/20 appearance-none cursor-pointer"
                          >
                            <option value="">No Badge</option>
                            <option value="Premium">Premium</option>
                            <option value="Best Seller">Best Seller</option>
                            <option value="Valley Special">Valley Special</option>
                            <option value="Handmade">Handmade</option>
                            <option value="100% Organic">100% Organic</option>
                           </select>
                           <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </FormControl>
                      <FormMessage className="text-[10px] font-bold text-red-500" />
                      </FormItem>
                  )}
              />

            </div>
          )}

          {/* STEP 3: STORY, CARD LIVE PREVIEW & CONFIRM */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-200">
              
              {/* Description */}
              <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                      <FormItem className="space-y-1">
                      <FormLabel className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 pl-1">Product Description</FormLabel>
                      <FormControl>
                          <Textarea 
                            placeholder="Describe the product valleys origin, quality parameters..." 
                            {...field} 
                            rows={3} 
                            className="rounded-xl border-none bg-slate-50 px-3 py-2 text-xs ring-offset-background placeholder:text-slate-300 focus-visible:ring-2 focus-visible:ring-emerald-700/25 font-semibold leading-relaxed"
                          />
                      </FormControl>
                      <FormMessage className="text-[10px] font-bold text-red-500" />
                      </FormItem>
                  )}
              />

              {/* iOS Style Live Preview Card Box */}
              <div className="border border-slate-100 bg-slate-50/50 p-4 rounded-3xl space-y-3">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block text-center">Live Catalog Mockup</span>
                
                {/* Mock Card */}
                <div className="bg-white p-3 rounded-2xl border border-slate-100/80 shadow-2xs max-w-[190px] mx-auto flex flex-col justify-between gap-3 scale-95 transition-all">
                  <div className="space-y-2">
                    <div className="relative w-full aspect-square rounded-xl bg-slate-50 overflow-hidden border border-slate-100/60">
                      {form.watch('imageUrl') && form.watch('imageUrl').startsWith('http') ? (
                        <img 
                          src={transformGoogleDriveUrl(form.watch('imageUrl'))} 
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400 font-bold">📦 Mock</div>
                      )}
                      
                      <span className="absolute top-1.5 right-1.5 text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md border bg-emerald-50/90 border-emerald-100/50 text-emerald-700">
                        {form.watch('tag') || 'In Stock'}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block">
                        {form.watch('category') || 'General'}
                      </span>
                      <h4 className="font-extrabold text-xs text-slate-800 truncate leading-snug mt-0.5" title={form.watch('name')}>
                        {form.watch('name') || 'Unnamed Product'}
                      </h4>
                      {form.watch('weight') ? (
                        <span className="text-slate-400 font-semibold text-[9px] lowercase block mt-0.5">
                          {form.watch('weight')} {form.watch('unit') || ''}
                        </span>
                      ) : (
                        <span className="text-transparent text-[9px] block mt-0.5">spacer</span>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-50 flex items-center justify-between">
                    <span className="font-black text-xs text-slate-800">₹{form.watch('price') || 0}</span>
                    <span className="text-[9px] font-extrabold text-slate-400">Qty: {form.watch('quantity') || 0}</span>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* Stepper Footer Controls */}
          <div className="flex gap-2.5 pt-4 mt-auto border-t border-slate-100">
            {currentStep > 0 && (
              <Button 
                type="button" 
                variant="ghost" 
                onClick={handleBack}
                className="flex-1 h-11 border border-slate-100 hover:bg-slate-50 hover:text-slate-700 text-slate-400 rounded-xl font-bold gap-1.5 transition-all text-xs"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </Button>
            )}

            {currentStep < 2 ? (
              <Button 
                type="button" 
                onClick={handleNext}
                className="flex-1 h-11 bg-slate-800 hover:bg-slate-900 active:scale-95 text-white font-extrabold rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all text-xs border-none"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="flex-1 h-11 bg-gradient-to-r from-emerald-600 to-green-700 hover:from-emerald-700 hover:to-green-800 active:scale-95 text-white font-extrabold rounded-xl shadow-lg shadow-emerald-800/10 flex items-center justify-center gap-1.5 transition-all text-xs border-none"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    {initialData ? 'Save Product' : 'Create Product'}
                  </>
                )}
              </Button>
            )}
          </div>

      </form>
    </Form>
  );
}
