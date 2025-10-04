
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
import { addProduct, updateProduct, Product } from '@/lib/firebase/shop';
import { Loader2 } from 'lucide-react';
import { transformGoogleDriveUrl } from '@/lib/utils';

const formSchema = z.object({
  name: z.string().min(3, { message: 'Product name must be at least 3 characters.' }),
  description: z.string().min(10, { message: 'Description must be at least 10 characters.' }),
  imageUrl: z.string().url({ message: 'Please enter a valid image URL.' }),
});

type FormData = z.infer<typeof formSchema>;

interface ProductFormProps {
    initialData?: Product;
    onSave: () => void;
}

export default function ProductForm({ initialData, onSave }: ProductFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
      imageUrl: initialData?.imageUrl || '',
    },
  });
  
  async function onSubmit(values: FormData) {
    setIsSubmitting(true);
    
    const finalValues = {
        ...values,
        imageUrl: transformGoogleDriveUrl(values.imageUrl)
    };
    
    try {
      if (initialData?.id) {
          await updateProduct(initialData.id, finalValues);
           toast({
                title: 'Product Updated!',
                description: 'The product has been successfully updated.',
           });
      } else {
          await addProduct(finalValues);
          toast({
            title: 'Product Added!',
            description: 'Your new product has been added to the shop.',
          });
      }
      onSave();
      form.reset();
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to ${initialData?.id ? 'update' : 'add'} product. Please try again.`,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
     <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
          <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Product Name</FormLabel>
                  <FormControl>
                      <Input placeholder="e.g., Kashmiri Saffron" {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
          />
          <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                      <Textarea placeholder="Describe the product..." {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
          />
           <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                  <FormItem>
                  <FormLabel>Image URL</FormLabel>
                  <FormControl>
                      <Input placeholder="https://example.com/image.png" {...field} />
                  </FormControl>
                  <FormMessage />
                  </FormItem>
              )}
          />
        <Button type="submit" className="w-full mt-4" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : (initialData ? 'Save Changes' : 'Add Product')}
        </Button>
      </form>
    </Form>
  );
}
