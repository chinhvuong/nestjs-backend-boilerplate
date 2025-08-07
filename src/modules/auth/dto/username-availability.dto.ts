import { ApiProperty } from '@nestjs/swagger';

export class UsernameAvailabilityDto {
  @ApiProperty({
    description: 'Whether the username is available',
    example: true,
  })
  available: boolean;

  @ApiProperty({
    description:
      'The suggested username (either the original or an alternative if taken)',
    example: 'acme_corporation',
  })
  suggestedUsername: string;
}
