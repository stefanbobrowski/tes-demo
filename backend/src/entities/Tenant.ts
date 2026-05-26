export class Tenant {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  createdAt?: Date;
  updatedAt?: Date;

  constructor(data: {
    id?: string;
    name: string;
    email: string;
    phone?: string;
  }) {
    this.id = data.id;
    this.name = data.name;
    this.email = data.email;
    this.phone = data.phone;
  }

  validate(): void {
    if (!this.name || this.name.trim() === '') {
      throw new Error('Name is required');
    }
    if (!this.email || this.email.trim() === '') {
      throw new Error('Email is required');
    }
    if (!this.email.includes('@')) {
      throw new Error('Invalid email address');
    }
  }
}

export default Tenant;
