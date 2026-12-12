from datetime import datetime, timezone
from decimal import Decimal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StrictInt,
    field_validator,
)


def _strip_non_empty(value: str, field_name: str) -> str:
    stripped = value.strip()
    if not stripped:
        raise ValueError(f"{field_name} cannot be blank")
    return stripped


class UserRegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Name cannot be blank")
        return stripped

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    is_admin: bool

    model_config = ConfigDict(from_attributes=True)


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class EventBase(BaseModel):
    event_code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=50)
    starts_at: datetime
    ticket_price: Decimal = Field(ge=0)
    seats_available: int = Field(ge=0)

    @field_validator("event_code")
    @classmethod
    def validate_event_code(cls, value: str) -> str:
        return _strip_non_empty(value, "event_code")

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return _strip_non_empty(value, "name")

    @field_validator("venue")
    @classmethod
    def validate_venue(cls, value: str) -> str:
        return _strip_non_empty(value, "venue")

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        return _strip_non_empty(value, "category")

    @field_validator("starts_at")
    @classmethod
    def normalize_starts_at_utc(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)

    @field_validator("ticket_price")
    @classmethod
    def validate_ticket_price(cls, value: Decimal) -> Decimal:
        if not value.is_finite():
            raise ValueError("ticket_price must be a finite decimal")
        exponent = value.as_tuple().exponent
        if isinstance(exponent, int) and exponent < -2:
            raise ValueError("ticket_price must have at most 2 decimal places")
        return value.quantize(Decimal("0.01"))


class EventCreate(EventBase):
    pass


class EventUpdate(EventBase):
    pass


class EventResponse(EventBase):
    id: int

    model_config = ConfigDict(from_attributes=True)


class BookingCreateRequest(BaseModel):
    tickets: StrictInt = Field(ge=1)


class AddSeatsRequest(BaseModel):
    seats: StrictInt = Field(ge=1)


class BookingResponse(BaseModel):
    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: Decimal
    booked_at: datetime
    status: str

    model_config = ConfigDict(from_attributes=True)


class BookingCreateResponse(BaseModel):
    booking: BookingResponse
    remaining_seats: int


class BookingEventSummary(BaseModel):
    id: int
    event_code: str
    name: str
    venue: str
    starts_at: datetime

    model_config = ConfigDict(from_attributes=True)


class BookingDetailResponse(BookingResponse):
    event: BookingEventSummary
