export class Lease {
  id?: string;
  propertyId: string;
  tenantId: string;
  startDate: Date;
  endDate: Date;
  monthlyRent: number;
  status: 'pending' | 'active' | 'expired' | 'cancelled';
  createdAt?: Date;
  updatedAt?: Date;

  constructor(data: {
    id?: string;
    propertyId: string;
    tenantId: string;
    startDate: string | Date;
    endDate: string | Date;
    monthlyRent: number | string;
    status?: string;
  }) {
    this.id = data.id;
    this.propertyId = data.propertyId;
    this.tenantId = data.tenantId;
    this.startDate = new Date(data.startDate);
    this.endDate = new Date(data.endDate);
    this.monthlyRent = Number(data.monthlyRent);
    this.status = (data.status as Lease['status']) || 'pending';
  }

  validate(): void {
    if (!this.propertyId) throw new Error('Property ID is required');
    if (!this.tenantId) throw new Error('Tenant ID is required');
    if (isNaN(this.startDate.getTime())) throw new Error('Invalid start date');
    if (isNaN(this.endDate.getTime())) throw new Error('Invalid end date');
    if (this.endDate <= this.startDate) {
      throw new Error('End date must be after start date');
    }
    if (!this.monthlyRent || this.monthlyRent <= 0) {
      throw new Error('Monthly rent must be a positive number');
    }
  }

  process(): void {
    if (this.status !== 'pending') {
      throw new Error('Only pending leases can be processed');
    }
    this.status = 'active';
  }
}

export default Lease;
