package com.evplatform.notification;

import com.evplatform.mail.MailService;
import com.evplatform.user.User;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    public record NotificationResponse(Long id, NotificationType type, String title, String message, Long bookingId,
                                       LocalDateTime createdAt, boolean read) {
        static NotificationResponse from(Notification n) {
            return new NotificationResponse(n.getId(), n.getType(), n.getTitle(), n.getMessage(), n.getBookingId(),
                    n.getCreatedAt(), n.isRead());
        }
    }

    public record NotificationList(List<NotificationResponse> items, long unread) {}

    private final NotificationRepository repo;
    private final MailService mail;
    private final Clock clock;

    public NotificationService(NotificationRepository repo, MailService mail, Clock clock) {
        this.repo = repo;
        this.mail = mail;
        this.clock = clock;
    }

    /** Saves an in-app alert and emails the same text. */
    @Transactional
    public void notify(User user, NotificationType type, String title, String message, Long bookingId) {
        repo.save(new Notification(user, type, title, message, bookingId, LocalDateTime.now(clock)));
        mail.send(user.getEmail(), title,
                "Hi " + user.getFullName() + ",\n\n" + message + "\n\n— EV Charging Platform");
    }

    @Transactional(readOnly = true)
    public NotificationList list(Long userId) {
        return new NotificationList(repo.findTop30ByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
                .map(NotificationResponse::from).toList(), repo.countByUserIdAndReadFalse(userId));
    }

    @Transactional
    public void markAllRead(Long userId) {
        repo.markAllRead(userId);
    }
}
