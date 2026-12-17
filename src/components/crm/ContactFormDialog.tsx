import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useCreateCRMContact } from '@/hooks/useCRMData';
import { describeDuplicateContactError } from '@/lib/duplicateContactError';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useClienteExistente } from '@/hooks/useClienteExistente';
import { buscarClienteExistente, criarContatoConfirmado, type ClienteExistente } from '@/lib/clienteExistente';
import { ClienteExistenteAviso, ClienteExistenteDialog } from './ClienteExistenteAviso';

interface ContactFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "Usar este cliente": nada é criado; a tela abre o cadastro que já existe. */
  onUsarExistente?: (contactId: string) => void;
}

export const ContactFormDialog = ({ open, onOpenChange, onUsarExistente }: ContactFormDialogProps) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    organization_name: '',
    notes: '',
  });
  const [erro, setErro] = useState<string | null>(null);

  const createContact = useCreateCRMContact();
  const queryClient = useQueryClient();
  const { data: existentes = [] } = useClienteExistente(formData.email, formData.phone, open);
  /** Clientes encontrados no momento de salvar: abre a escolha entre usar o existente e criar mesmo assim. */
  const [pendente, setPendente] = useState<ClienteExistente[] | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const fechar = () => {
    setFormData({ name: '', email: '', phone: '', organization_name: '', notes: '' });
    setErro(null);
    setPendente(null);
    onOpenChange(false);
  };

  const usarExistente = (c: ClienteExistente) => {
    fechar();
    toast.info(`Nenhum cadastro novo foi criado. Cliente existente: ${c.name || 'sem nome'}.`);
    onUsarExistente?.(c.id);
  };

  const criarMesmoAssim = async (c: ClienteExistente) => {
    setOcupado(true);
    try {
      await criarContatoConfirmado({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        existenteId: c.id,
        organizationName: formData.organization_name.trim(),
        notes: formData.notes.trim(),
      });
      queryClient.invalidateQueries({ queryKey: ['crm-contacts'] });
      toast.success('Contato criado com sucesso');
      fechar();
    } catch (err) {
      setPendente(null);
      setErro((err as any)?.message || 'Não foi possível criar o contato. Tente novamente.');
    } finally {
      setOcupado(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) return;
    setErro(null);

    const achados = await buscarClienteExistente(formData.email, formData.phone);
    if (achados.length > 0) {
      setPendente(achados);
      return;
    }

    try {
      await createContact.mutateAsync({
        clint_id: `local-${Date.now()}`,
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        organization_name: formData.organization_name.trim() || null,
        notes: formData.notes.trim() || null,
      });
    } catch (err) {
      const duplicado = await describeDuplicateContactError(err);
      setErro(
        duplicado
          ? `${duplicado} Busque o lead existente em vez de criar um novo.`
          : (err as any)?.message || 'Não foi possível criar o contato. Tente novamente.',
      );
      return;
    }

    setFormData({ name: '', email: '', phone: '', organization_name: '', notes: '' });
    setErro(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo Contato</DialogTitle>
        </DialogHeader>

        {erro && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        )}

        <ClienteExistenteAviso clientes={existentes} onUsar={usarExistente} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Nome do contato"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => {
                setErro(null);
                setFormData(prev => ({ ...prev, email: e.target.value }));
              }}
              placeholder="email@exemplo.com"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Telefone</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => {
                setErro(null);
                setFormData(prev => ({ ...prev, phone: e.target.value }));
              }}
              placeholder="(11) 99999-9999"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="organization">Organização</Label>
            <Input
              id="organization"
              value={formData.organization_name}
              onChange={(e) => setFormData(prev => ({ ...prev, organization_name: e.target.value }))}
              placeholder="Nome da empresa"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Observações</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Notas sobre o contato..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createContact.isPending || !formData.name.trim()}>
              {createContact.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Criar Contato
            </Button>
          </div>
        </form>
      </DialogContent>
      <ClienteExistenteDialog
        clientes={pendente}
        ocupado={ocupado}
        efeitoUsar="Usar este cliente não cria cadastro novo e abre o que já existe."
        onUsar={usarExistente}
        onCriarMesmoAssim={criarMesmoAssim}
        onFechar={() => setPendente(null)}
      />
    </Dialog>
  );
};
