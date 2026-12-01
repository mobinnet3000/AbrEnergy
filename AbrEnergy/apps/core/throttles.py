from rest_framework.throttling import AnonRateThrottle, UserRateThrottle


class AuthAnonRateThrottle(AnonRateThrottle):
    """
    Limits unauthenticated attempts to auth endpoints (login, register, password reset)
    to protect against credential stuffing, brute force, and account enumeration.
    Configured via REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['auth_anon'] = '10/minute'.
    Gracefully disables when rate is unconfigured (e.g. in test suite).
    """
    scope = "auth_anon"

    def get_rate(self):
        try:
            return super().get_rate()
        except Exception:
            return None


class CardPublicAnonRateThrottle(AnonRateThrottle):
    """
    Limits anonymous public Energy Card token lookups to mitigate token enumeration/scraping.
    Configured via REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['card_public_anon'] = '60/minute'.
    """
    scope = "card_public_anon"

    def get_rate(self):
        try:
            return super().get_rate()
        except Exception:
            return None


class CardPublicUserRateThrottle(UserRateThrottle):
    """
    Limits authenticated public Energy Card token lookups to mitigate token enumeration/scraping.
    Configured via REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['card_public_user'] = '60/minute'.
    """
    scope = "card_public_user"

    def get_rate(self):
        try:
            return super().get_rate()
        except Exception:
            return None


class CardActionAnonRateThrottle(AnonRateThrottle):
    """
    Limits anonymous Energy Card creation/publish/revoke/regenerate/download actions.
    Configured via REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['card_action_anon'] = '15/minute'.
    """
    scope = "card_action_anon"

    def get_rate(self):
        try:
            return super().get_rate()
        except Exception:
            return None


class CardActionUserRateThrottle(UserRateThrottle):
    """
    Limits authenticated Energy Card creation/publish/revoke/regenerate/download actions.
    Configured via REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['card_action_user'] = '15/minute'.
    """
    scope = "card_action_user"

    def get_rate(self):
        try:
            return super().get_rate()
        except Exception:
            return None


class CardReadAnonRateThrottle(AnonRateThrottle):
    """
    Limits anonymous Energy Card detail and gamification progress reads.
    Configured via REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['card_read_anon'] = '60/minute'.
    """
    scope = "card_read_anon"

    def get_rate(self):
        try:
            return super().get_rate()
        except Exception:
            return None


class CardReadUserRateThrottle(UserRateThrottle):
    """
    Limits authenticated Energy Card detail and gamification progress reads.
    Configured via REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['card_read_user'] = '60/minute'.
    """
    scope = "card_read_user"

    def get_rate(self):
        try:
            return super().get_rate()
        except Exception:
            return None


class AuthUserRateThrottle(UserRateThrottle):
    """
    Limits authenticated user attempts to sensitive auth actions.
    Configured via REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['auth_user'] = '30/minute'.
    """
    scope = "auth_user"

    def get_rate(self):
        try:
            return super().get_rate()
        except Exception:
            return None


class InquiryAnonRateThrottle(AnonRateThrottle):
    """
    Limits unauthenticated public submissions to contact requests and project inquiries
    to prevent spam flooding and resource exhaustion.
    Configured via REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['inquiry_anon'] = '5/minute'.
    """
    scope = "inquiry_anon"

    def get_rate(self):
        try:
            return super().get_rate()
        except Exception:
            return None


class AnalyticsExportRateThrottle(UserRateThrottle):
    """
    Limits authenticated admin/analyst Excel export requests to prevent abuse.
    Configured via REST_FRAMEWORK['DEFAULT_THROTTLE_RATES']['analytics_export'] = '10/minute'.
    """
    scope = "analytics_export"

    def get_rate(self):
        try:
            return super().get_rate()
        except Exception:
            return None
