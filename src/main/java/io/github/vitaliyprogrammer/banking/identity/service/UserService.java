package io.github.vitaliyprogrammer.banking.identity.service;

import io.github.vitaliyprogrammer.banking.identity.dto.response.UserResponseDto;
import java.util.UUID;

public interface UserService {

    UserResponseDto getById(UUID userId);

    /** For the operations that send the client's money to somebody else: refuses them until the email is confirmed. */
    void requireConfirmedEmail(UUID userId);

    /** Creates an admin with this email unless an account with it already exists. */
    void createAdminIfAbsent(String email, String password);
}
