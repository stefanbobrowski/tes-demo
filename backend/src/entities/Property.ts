export class Property {
  id?: string;
  address: string;
  price: number;
  bedrooms?: number;
  bathrooms?: number;
  status: 'available' | 'approved' | 'leased' | 'inactive';
  approvedBy?: string;
  approvedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;

  constructor(data: {
    id?: string;
    address: string;
    price: number | string;
    bedrooms?: number;
    bathrooms?: number;
    status?: string;
    approvedBy?: string;
  }) {
    this.id = data.id;
    this.address = data.address;
    this.price = Number(data.price);
    this.bedrooms = data.bedrooms ? Number(data.bedrooms) : undefined;
    this.bathrooms = data.bathrooms ? Number(data.bathrooms) : undefined;
    this.status = (data.status as Property['status']) || 'available';
    this.approvedBy = data.approvedBy;
  }

  validate(): void {
    if (!this.address || this.address.trim() === '') {
      throw new Error('Address is required');
    }
    if (!this.price || this.price <= 0) {
      throw new Error('Price must be a positive number');
    }
    if (
      !['available', 'approved', 'leased', 'inactive'].includes(this.status)
    ) {
      throw new Error(`Invalid status: ${this.status}`);
    }
  }

  approve(approvedBy: string): void {
    if (this.status !== 'available') {
      throw new Error('Only available properties can be approved');
    }
    this.status = 'approved';
    this.approvedBy = approvedBy;
    this.approvedAt = new Date();
  }
}

export default Property;
