import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { isUniqueViolation } from '../common/all-exceptions.filter';
import { PublicUser } from './auth.types';
import { SigninDto } from './dto/signin.dto';
import { SignupDto } from './dto/signup.dto';
import { User } from './user.entity';

const BCRYPT_COST = 10;
const INVALID_CREDENTIALS = 'Invalid username or password';

function toPublic(user: User): PublicUser {
  const { id, username, fullName, phone, role, createdAt } = user;
  return { id, username, fullName, phone, role, createdAt };
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  async signup(dto: SignupDto): Promise<PublicUser> {
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_COST);
    try {
      const user = await this.users.save(
        this.users.create({ username: dto.username, passwordHash, fullName: dto.fullName, phone: dto.phone }),
      );
      return toPublic(user);
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictException('Username is already taken');
      throw err;
    }
  }

  async signin(dto: SigninDto): Promise<PublicUser> {
    // password_hash is select:false on the entity, so ask for it explicitly here (the only place it is read).
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.username = :username', { username: dto.username })
      .getOne();
    // Same message for unknown user and wrong password, so usernames can't be probed.
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    return toPublic(user);
  }

  async findById(id: number): Promise<PublicUser | null> {
    const user = await this.users.findOneBy({ id });
    return user ? toPublic(user) : null;
  }

  signToken(user: PublicUser): Promise<string> {
    return this.jwt.signAsync({ sub: user.id, role: user.role });
  }
}
