import {
  PipeTransform,
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

@Injectable()
export class ParseTelemetryArrayPipe<T extends object>
  implements PipeTransform<unknown, Promise<T[]>>
{
  constructor(private readonly dtoClass: new () => T) {}

  async transform(value: unknown): Promise<T[]> {
    const items = Array.isArray(value) ? value : [value];

    if (items.length === 0) {
      throw new BadRequestException('Payload must not be empty');
    }

    const instances = plainToInstance(this.dtoClass, items);
    const allErrors: string[] = [];

    for (let i = 0; i < instances.length; i++) {
      const errors = await validate(instances[i] as object, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });
      if (errors.length > 0) {
        const msgs = errors.flatMap((e) =>
          Object.values(e.constraints ?? {}),
        );
        allErrors.push(`[${i}]: ${msgs.join('; ')}`);
      }
    }

    if (allErrors.length > 0) {
      throw new BadRequestException(allErrors);
    }

    return instances;
  }
}
