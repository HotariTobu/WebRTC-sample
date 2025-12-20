import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { messageInputSchema, type MessageInputFormData } from '@/schemas';

interface MessageInputProps {
  onSend: (content: string) => boolean;
  disabled?: boolean;
}

export function MessageInput({ onSend, disabled }: MessageInputProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MessageInputFormData>({
    resolver: zodResolver(messageInputSchema),
    defaultValues: {
      content: '',
    },
  });

  const onSubmit = (data: MessageInputFormData) => {
    const success = onSend(data.content);
    if (success) {
      reset();
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex gap-2 p-4 border-t"
    >
      <div className="flex-1">
        <Input
          {...register('content')}
          placeholder="Type a message..."
          disabled={disabled}
          autoComplete="off"
        />
        {errors.content && (
          <p className="text-xs text-destructive mt-1">
            {errors.content.message}
          </p>
        )}
      </div>
      <Button type="submit" size="icon" disabled={disabled}>
        <Send className="h-4 w-4" />
      </Button>
    </form>
  );
}
