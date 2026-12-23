export type RequestModuleType = 'transportation' | 'maintenance' | 'asset';

export type TransportationPurpose = 'Client Visit' | 'Airport' | 'Logistics';
export type TransportationStatus = 'Pending' | 'Approved' | 'Dispatched' | 'Completed' | 'Cancelled';

export type MaintenanceCategory = 'Electrical' | 'HVAC' | 'Facility';
export type RequestPriority = 'Low' | 'Normal' | 'High' | 'Urgent';
export type MaintenanceStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export type AssetRequestStatus = 'Pending' | 'Approved' | 'Issued' | 'Rejected';

export type ItSupportRequestType = 'ticket' | 'reset' | 'hardware' | 'software' | 'network';
export type ItSupportStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export interface TransportationRequest {
  id: string;
  tripId: string;
  requester: string;
  requesterId?: string;
  department?: string;
  purpose: TransportationPurpose;
  route: string;
  dateTime: string;
  vehicle?: string;
  status: TransportationStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MaintenanceRequest {
  id: string;
  ticketId: string;
  locationAsset: string;
  category: MaintenanceCategory;
  reportedBy: string;
  reportedById?: string;
  department?: string;
  priority: RequestPriority;
  estimatedCost?: number;
  status: MaintenanceStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetRequest {
  id: string;
  requestId: string;
  requester: string;
  requesterId?: string;
  department?: string;
  requestedItem: string;
  priority: RequestPriority;
  neededBy: string;
  estimatedValue?: number;
  status: AssetRequestStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ItSupportTicket {
  id: string;
  ticketRef: string;
  requestType: ItSupportRequestType;
  category: string;
  summary: string;
  requester: string;
  requesterId?: string;
  department?: string;
  priority: RequestPriority;
  status: ItSupportStatus;
  details: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export type AnyRequestRecord =
  | TransportationRequest
  | MaintenanceRequest
  | AssetRequest
  | ItSupportTicket;
