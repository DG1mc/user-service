import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { CreateUserDto, UserRole } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { ResourceNotFoundException } from '../common/exceptions/resource-not-found.exception.js';

export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  role: string;
  createdAt: Date;
}

@Injectable()
export class UsersService {
  private users: User[] = [
    {
      id: 1,
      name: 'Administrator',
      email: 'admin@example.com',
      password: 'admin12345', // simulasi, seharusnya di-hash
      role: UserRole.ADMIN,
      createdAt: new Date(),
    },
  ];
  private nextId = 2;

  private toResponse(user: User): UserResponseDto {
    return plainToInstance(UserResponseDto, user, { excludeExtraneousValues: true });
  }

  private findUser(id: number): User {
    const user = this.users.find((u) => u.id === id);
    if (!user) {
      throw new ResourceNotFoundException('User', id);
    }
    return user;
  }

  async findAll(): Promise<UserResponseDto[]> {
    return this.users.map((u) => this.toResponse(u));
  }

  async findOne(id: number): Promise<UserResponseDto> {
    return this.toResponse(this.findUser(id));
  }

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    if (this.users.some((u) => u.email === dto.email)) {
      throw new ConflictException('Email sudah terdaftar'); // 409
    }
    const user: User = {
      id: this.nextId++,
      name: dto.name,
      email: dto.email,
      password: dto.password,
      role: dto.role ?? UserRole.USER,
      createdAt: new Date(),
    };
    this.users.push(user);
    return this.toResponse(user);
  }

  async update(id: number, dto: UpdateUserDto): Promise<UserResponseDto> {
    const user = this.findUser(id);
    if (dto.email && this.users.some((u) => u.email === dto.email && u.id !== id)) {
      throw new ConflictException('Email sudah terdaftar');
    }
    Object.assign(user, dto);
    return this.toResponse(user);
  }

  async remove(id: number): Promise<void> {
    const user = this.findUser(id);
    this.users.splice(this.users.indexOf(user), 1);
  }

  // (Nilai plus) Login simulasi: mengembalikan token palsu (base64)
  async login(dto: LoginDto) {
    const user = this.users.find((u) => u.email === dto.email && u.password === dto.password);
    if (!user) {
      throw new UnauthorizedException('Email atau password salah');
    }
    const accessToken = Buffer.from(JSON.stringify({ sub: user.id, role: user.role })).toString('base64');
    return { accessToken, user: this.toResponse(user) };
  }
}