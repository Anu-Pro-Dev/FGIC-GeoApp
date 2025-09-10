export interface Translations {
  productName: string;
  login: string;
  logout: string;
  welcome_to: string;
  tagline: string;
  username: string;
  password: string;
  placeholder_username: string;
  placeholder_password: string;
  captcha: string;
  placeholder_captcha: string; // Fixed typo from original
  remember_me: string;
  transaction_date: string;
  transaction_time: string;
  punch_in: string;
  punch_in_success: string;
  punch_in_message: string;
  error_username: string;
  error_password: string;
  error_captcha: string;
  error_captcha_incorrect: string;
  version: string;
  loading: string;
  buttons: {
    login: string;
    logging_in: string;
    punch_in: string;
    close: string;
  };
  toastNotifications: {
    cache_success: string;
    cache_error: string;
    session_error: string;
    office_location_error: string;
    location_error: string;
    location_fetch_error: string;
    user_error: string;
    user_parse_error: string;
    geolocation_error: string;
    user_denied: string;
    servertime_error: string;
    loc_time_error: string;
    geofence_error: string;
    punch_success: string;
    punch_error: string;
    punch_process_error: string;
    login_success: string;
    login_error: string;
    logout_success: string;
    logout_error: string;
    invalid_user: string;
    server_not_reachable: string;
    missing_credentials: string;
    logout_failed: string;
  };
}