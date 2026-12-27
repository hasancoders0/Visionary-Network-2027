export type OpportunityContactType = "Lead" | "Client";

export type OpportunityContact = {
  id: string;
  type: OpportunityContactType;
  sourceId: string;
  leadId?: string;
  clientId?: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  registrationStatus?: string;
};

export type OpportunityFollowUpSlot = {
  id?: string;
  active: boolean;
  date: string;
};
