import type {
  LiftMode,
  PropertyType,
  RoomPresetId,
  ServiceCategory,
} from '../../core/domain/trip.models';
import type {
  DatePreference,
  ExtraId,
  QuotePhoto,
  TariffZoneId,
  TierId,
  TimeWindow,
} from '../../core/domain/trip.models';

export interface InsforgeCustomerDto {
  readonly full_name: string;
  readonly phone: string;
  readonly email: string;
}

export interface InsforgePhotoMetaDto {
  readonly id: string;
  readonly file_name: string;
  readonly mime_type: 'image/webp' | 'image/jpeg';
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly created_at: string;
}

export interface InsforgePriceLineDto {
  readonly key: 'displacement';
  readonly amount_eur: number | null;
  readonly detail: string;
}

export interface InsforgePropertyAccessDto {
  readonly floor: string;
  readonly lift: LiftMode | null;
}

/**
 * Wire DTOs prepared for Phase 2 Insforge backend integration. Amounts are
 * net and only represent an oriented displacement estimate; no tax field
 * exists by design.
 */
export interface InsforgeQuoteRequestDto {
  readonly schema_version: 2;
  readonly client_reference: string;
  readonly pickup_text: string;
  readonly destination_text: string;
  readonly service_category: ServiceCategory | null;
  readonly property_type: PropertyType | null;
  readonly origin_access: InsforgePropertyAccessDto;
  readonly destination_access: InsforgePropertyAccessDto;
  readonly tier_id: TierId;
  readonly selected_extra_ids: readonly ExtraId[];
  readonly rooms_preset_id: RoomPresetId;
  readonly date_preference: DatePreference;
  readonly custom_date: string;
  readonly time_window: TimeWindow;
  readonly distance_km: number | null;
  readonly tariff_zone: TariffZoneId | null;
  readonly requires_ferry: boolean;
  readonly estimated_price_eur: number | null;
  readonly price_lines: readonly InsforgePriceLineDto[];
  readonly notes: string;
  readonly customer: InsforgeCustomerDto;
  readonly photos: readonly InsforgePhotoMetaDto[];
  readonly auth_user_id: string | null;
}

export interface InsforgeQuoteResponseDto {
  readonly reference_code: string;
  readonly estimated_price_eur: number | null;
  readonly created_at: string;
}

export interface InsforgeOfferDto {
  readonly id: string;
  readonly route_title: string;
  readonly area_subtitle: string;
  readonly badge_text: string;
  readonly transit_info: string;
  readonly requires_ferry: boolean;
}

export function toPhotoMetaDto(photo: QuotePhoto): InsforgePhotoMetaDto {
  return {
    id: photo.id,
    file_name: photo.fileName,
    mime_type: photo.mimeType,
    width: photo.width,
    height: photo.height,
    bytes: photo.bytes,
    created_at: photo.createdAtIso,
  };
}
