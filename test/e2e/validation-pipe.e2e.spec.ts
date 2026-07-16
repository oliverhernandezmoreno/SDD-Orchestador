import { BadRequestException } from '@nestjs/common';
import { IsInt, IsString } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { createValidationPipe } from '../../src/shared/http/create-validation-pipe';

class ValidationFixtureDto {
  @IsString()
  public name!: string;

  @IsInt()
  public count!: number;
}

const metadata = { type: 'body' as const, metatype: ValidationFixtureDto };

describe('production validation pipe', () => {
  it('constructs and accepts a valid payload with transformation', async () => {
    const pipe = createValidationPipe();
    const result: unknown = await pipe.transform({ name: 'story', count: 2 }, metadata);

    expect(result).toBeInstanceOf(ValidationFixtureDto);
    expect(result).toEqual({ name: 'story', count: 2 });
  });

  it('rejects unknown fields', async () => {
    const pipe = createValidationPipe();

    await expect(
      pipe.transform({ name: 'story', count: 2, unknown: true }, metadata),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects an invalid type without implicit conversion', async () => {
    const pipe = createValidationPipe();

    await expect(pipe.transform({ name: 'story', count: '2' }, metadata)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
