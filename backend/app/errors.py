"""Domain exceptions. The service layer raises these; main.py maps them to HTTP responses."""


class DomainError(Exception):
    status_code = 400


class UnauthorizedError(DomainError):
    status_code = 401


class ForbiddenError(DomainError):
    status_code = 403


class NotFoundError(DomainError):
    status_code = 404


class ConflictError(DomainError):
    status_code = 409


class BusinessRuleError(DomainError):
    """A request that is well-formed but violates a business rule (400)."""
    status_code = 400
