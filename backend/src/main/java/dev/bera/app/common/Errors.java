package dev.bera.app.common;

import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class Errors {

  private static final Logger log = LoggerFactory.getLogger(Errors.class);

  @ExceptionHandler(ApiException.class)
  ResponseEntity<?> known(ApiException e) {
    return reply(e.status, e.getMessage());
  }

  // Covers the no_overlap exclusion constraint (SQLSTATE 23P01), which is the
  // last line of defence when two bookings for one employee race each other.
  @ExceptionHandler(DataIntegrityViolationException.class)
  ResponseEntity<?> conflict(Exception e) {
    return reply(409, "İşlem mevcut kayıtlarla çakışıyor.");
  }

  @ExceptionHandler(
    {
      HttpMessageNotReadableException.class,
      MethodArgumentTypeMismatchException.class,
    }
  )
  ResponseEntity<?> bad(Exception e) {
    return reply(400, "Geçersiz istek.");
  }

  @ExceptionHandler(NoResourceFoundException.class)
  ResponseEntity<?> missing(Exception e) {
    return reply(404, "Kayıt bulunamadı.");
  }

  @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
  ResponseEntity<?> method(Exception e) {
    return reply(405, "Yöntem desteklenmiyor.");
  }

  @ExceptionHandler(Exception.class)
  ResponseEntity<?> other(Exception e) {
    // Spring's own request errors (missing parameter, unsupported media type)
    // carry their status; only the rest is a server fault.
    if (
      e instanceof ErrorResponse r && r.getStatusCode().is4xxClientError()
    ) return reply(r.getStatusCode().value(), "Geçersiz istek.");
    log.error("Request failed", e);
    return reply(500, "İşlem tamamlanamadı.");
  }

  private static ResponseEntity<?> reply(int status, String message) {
    return ResponseEntity.status(status).body(Map.of("error", message));
  }
}
