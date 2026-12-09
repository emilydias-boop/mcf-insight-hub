import { useQuery } from '@tanstack/react-query';
import { orContatoPorTermo } from '@/lib/contactSearch';
import { supabase } from '@/integrations/supabase/client';
import { differenceInDays } from 'date-fns';

export type ThermalStatus = 'quente' | 'morno' | 'frio' | 'perdido' | 'sem_deal';

export interface EnrichedContact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  organization_name: string | null;
  tags: any[];
  created_at: string;
  latestDeal: {
    id: string;
    name: string;
    stage_name: string | null;
    stage_color: string | null;
    origin_name: string | null;
    origin_id: string | null;
    original_sdr_email: string | null;
    r1_closer_email: string | null;
    stage_moved_at: string | null;
    last_worked_at: string | null;
    created_at: string | null;
  } | null;
  latestAnyDealId: string | null;
  thermalStatus: ThermalStatus;
  daysSinceActivity: number | null;
  sdrName: string | null;
  closerName: string | null;
  ownerName: string | null;
  ownerEmail: string | null;
}

interface ProfileMap {
  [email: string]: string;
}

const getThermalStatus = (daysSince: number | null): ThermalStatus => {
  if (daysSince === null) return 'sem_deal';
  if (daysSince <= 3) return 'quente';
  if (daysSince <= 7) return 'morno';
  if (daysSince <= 14) return 'frio';
  return 'perdido';
};

interface PaginatedResult {
  contacts: EnrichedContact[];
  totalCount: number;
}

const fetchContactsPage = async (page: number, pageSize: number, searchTerm?: string, buOriginIds?: string[]): Promise<PaginatedResult> => {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  // 1. Fetch contacts with deals + count
  let query = supabase
    .from('crm_contacts')
    .select(`
      id, name, email, phone, organization_name, tags, created_at,
      crm_deals(
        id, name, stage_id, origin_id, created_at,
        original_sdr_email, r1_closer_email, owner_id,
        stage_moved_at, last_worked_at,
        crm_stages(stage_name, color),
        crm_origins(name)
      )
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  // Hide archived contacts (merged duplicates)
  query = query.or('is_archived.is.null,is_archived.eq.false');

  if (searchTerm && searchTerm.length >= 3) {
    query = query.or(orContatoPorTermo(searchTerm));
  }

  const { data: contacts, error: contactsError, count } = await query;

  if (contactsError) throw contactsError;
  if (!contacts) return { contacts: [], totalCount: 0 };

  // 2. Collect unique emails for SDR/Closer name resolution
  const emailsToResolve = new Set<string>();
  contacts.forEach((c: any) => {
    c.crm_deals?.forEach((d: any) => {
      if (d.original_sdr_email) emailsToResolve.add(d.original_sdr_email.toLowerCase());
      if (d.r1_closer_email) emailsToResolve.add(d.r1_closer_email.toLowerCase());
      if (d.owner_id) emailsToResolve.add(d.owner_id.toLowerCase());
    });
  });

  // 3. Resolve profile names
  let profileMap: ProfileMap = {};
  if (emailsToResolve.size > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('email, full_name')
      .in('email', Array.from(emailsToResolve));

    if (profiles) {
      profiles.forEach((p: any) => {
        if (p.email) profileMap[p.email.toLowerCase()] = p.full_name || p.email;
      });
    }
  }

  // 6. Build enriched contacts
  const now = new Date();
  const enriched: EnrichedContact[] = contacts.map((contact: any) => {
    const deals = contact.crm_deals || [];
    const latestAnyDealId = deals.length > 0
      ? [...deals].sort((a: any, b: any) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )[0].id
      : null;
    // Filter deals by BU origin IDs when provided
    const buDeals = buOriginIds && buOriginIds.length > 0
      ? deals.filter((d: any) => d.origin_id && buOriginIds.includes(d.origin_id))
      : deals;
    const latestDeal = buDeals.length > 0
      ? buDeals.sort((a: any, b: any) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )[0]
      : null;

    let daysSinceActivity: number | null = null;
    if (latestDeal) {
      const refDate = latestDeal.last_worked_at || latestDeal.stage_moved_at || latestDeal.created_at;
      if (refDate) {
        daysSinceActivity = differenceInDays(now, new Date(refDate));
      }
    }

    const sdrEmail = (latestDeal?.original_sdr_email || latestDeal?.owner_id)?.toLowerCase();
    const closerEmail = latestDeal?.r1_closer_email?.toLowerCase();
    const ownerEmail = latestDeal?.owner_id?.toLowerCase() || null;

    return {
      id: contact.id,
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      organization_name: contact.organization_name,
      tags: contact.tags || [],
      created_at: contact.created_at,
      latestDeal: latestDeal ? {
        id: latestDeal.id,
        name: latestDeal.name,
        stage_name: latestDeal.crm_stages?.stage_name || null,
        stage_color: latestDeal.crm_stages?.color || null,
        origin_name: latestDeal.crm_origins?.name || null,
        origin_id: latestDeal.origin_id,
        original_sdr_email: latestDeal.original_sdr_email,
        r1_closer_email: latestDeal.r1_closer_email,
        stage_moved_at: latestDeal.stage_moved_at,
        last_worked_at: latestDeal.last_worked_at,
        created_at: latestDeal.created_at,
      } : null,
      latestAnyDealId,
      thermalStatus: getThermalStatus(daysSinceActivity),
      daysSinceActivity,
      sdrName: sdrEmail ? (profileMap[sdrEmail] || sdrEmail) : null,
      closerName: closerEmail ? (profileMap[closerEmail] || closerEmail) : null,
      ownerName: ownerEmail ? (profileMap[ownerEmail] || ownerEmail) : null,
      ownerEmail,
    };
  });

  return { contacts: enriched, totalCount: count || 0 };
};

export const useContactsEnriched = (searchTerm?: string, page: number = 1, pageSize: number = 50, buOriginIds?: string[], enabled: boolean = true) => {
  return useQuery({
    queryKey: ['contacts-enriched', searchTerm || '', page, pageSize, buOriginIds || []],
    queryFn: () => fetchContactsPage(page, pageSize, searchTerm, buOriginIds),
    staleTime: 30000,
    enabled,
  });
};

// Export unique filter options derived from enriched contacts
export const useContactFilterOptions = (contacts: EnrichedContact[]) => {
  const pipelines = Array.from(new Set(
    contacts
      .filter(c => c.latestDeal?.origin_name)
      .map(c => ({ id: c.latestDeal!.origin_id!, name: c.latestDeal!.origin_name! }))
      .map(p => JSON.stringify(p))
  )).map(s => JSON.parse(s));

  const stages = Array.from(new Set(
    contacts
      .filter(c => c.latestDeal?.stage_name)
      .map(c => c.latestDeal!.stage_name!)
  ));

  const sdrs = Array.from(new Set(
    contacts.filter(c => c.sdrName).map(c => c.sdrName!)
  ));

  const closers = Array.from(new Set(
    contacts.filter(c => c.closerName).map(c => c.closerName!)
  ));

  return { pipelines, stages, sdrs, closers };
};
