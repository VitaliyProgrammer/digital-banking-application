package io.github.vitaliyprogrammer.banking.identity.controller;

import io.github.vitaliyprogrammer.banking.identity.dto.request.EmailConfirmationRequestDto;
import io.github.vitaliyprogrammer.banking.identity.dto.request.LoginRequestDto;
import io.github.vitaliyprogrammer.banking.identity.dto.request.PasswordResetConfirmRequestDto;
import io.github.vitaliyprogrammer.banking.identity.dto.request.PasswordResetRequestDto;
import io.github.vitaliyprogrammer.banking.identity.dto.request.RefreshRequestDto;
import io.github.vitaliyprogrammer.banking.identity.dto.request.RegisterRequestDto;
import io.github.vitaliyprogrammer.banking.identity.dto.response.TokenResponseDto;
import io.github.vitaliyprogrammer.banking.identity.dto.response.UserResponseDto;
import io.github.vitaliyprogrammer.banking.identity.service.AuthenticationService;
import io.github.vitaliyprogrammer.banking.identity.service.EmailConfirmationService;
import io.github.vitaliyprogrammer.banking.identity.service.PasswordResetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/authentication")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Registration, login and session management")
public class AuthenticationController {

    private final AuthenticationService authenticationService;

    private final PasswordResetService passwordResetService;

    private final EmailConfirmationService emailConfirmationService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Register a new client",
            description = "Creates an active client account and emails a link that confirms the address. "
                    + "Staff roles cannot be self-assigned. 429 after too many requests from one IP address")
    public UserResponseDto register(@Valid @RequestBody RegisterRequestDto request, HttpServletRequest httpRequest) {

        return authenticationService.register(request, httpRequest.getRemoteAddr());
    }

    @PostMapping("/login")
    @ResponseStatus(HttpStatus.OK)
    @Operation(summary = "Log in",
            description = "Exchanges email and password for an access token and a refresh token")
    public TokenResponseDto login(@Valid @RequestBody LoginRequestDto request) {

        return authenticationService.login(request);
    }

    @PostMapping("/refresh")
    @ResponseStatus(HttpStatus.OK)
    @Operation(summary = "Refresh tokens",
            description = "Rotates the refresh token: the old one is revoked, a new pair is returned. "
                    + "Reusing a revoked token revokes all sessions of the user")
    public TokenResponseDto refresh(@Valid @RequestBody RefreshRequestDto request) {

        return authenticationService.refresh(request);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Log out",
            description = "Revokes the refresh token. Logging out twice is not an error")
    public void logout(@Valid @RequestBody RefreshRequestDto request) {

        authenticationService.logout(request);
    }

    @PostMapping("/password-reset")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @Operation(summary = "Forgot password",
            description = "Emails a one-time link (30 minutes) if the address has an account. The answer is the same "
                    + "either way, so it never reveals who has an account. 429 after too many requests from one IP address")
    public void requestPasswordReset(@Valid @RequestBody PasswordResetRequestDto request,
                                     HttpServletRequest httpRequest) {

        passwordResetService.requestReset(request.email(), httpRequest.getRemoteAddr());
    }

    @PostMapping("/password-reset/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Set a new password",
            description = "With the token from the emailed link. Works once; every session of the user is ended")
    public void confirmPasswordReset(@Valid @RequestBody PasswordResetConfirmRequestDto request) {

        passwordResetService.resetPassword(request);
    }

    @PostMapping("/email-confirmation/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Confirm the email",
            description = "With the token from the emailed link. Needs no login: the link may be opened on another device")
    public void confirmEmail(@Valid @RequestBody EmailConfirmationRequestDto request) {

        emailConfirmationService.confirm(request.token());
    }
}
