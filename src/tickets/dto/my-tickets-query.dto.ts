import { EventStatus, TicketStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';

/** Optional filters for `GET /tickets/mine` (#815). */
export class MyTicketsQueryDto {
  /** Filter by ticket status (VALID, USED, REVOKED, RESALE). */
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  /** Filter by the status of the event the ticket belongs to. */
  @IsOptional()
  @IsEnum(EventStatus)
  eventStatus?: EventStatus;
}
