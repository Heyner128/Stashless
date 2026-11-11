package me.heyner.stashless.identity.application;

import jakarta.validation.Valid;
import me.heyner.stashless.identity.application.dto.RegisterUserDto;
import me.heyner.stashless.identity.application.dto.UpdateUserDto;
import me.heyner.stashless.identity.application.dto.UserDto;
import me.heyner.stashless.identity.domain.User;
import me.heyner.stashless.identity.domain.UserRepository;
import me.heyner.stashless.shared.domain.ExistingEntityException;
import org.modelmapper.ModelMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UserService implements UserDetailsService {

  private static final Logger logger = LoggerFactory.getLogger(UserService.class);
  private final UserRepository userRepository;
  private final ModelMapper modelMapper = new ModelMapper();
  private final PasswordEncoder passwordEncoder;

  public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
    this.userRepository = userRepository;
    this.passwordEncoder = passwordEncoder;
  }

  public UserDto signUp(@Valid RegisterUserDto registerUserDto) throws ExistingEntityException {
    try {
      User user =
          new User(
              registerUserDto.getEmail(),
              registerUserDto.getUsername(),
              java.util.Objects.requireNonNull(registerUserDto.getPassword()),
              passwordEncoder);
      userRepository.save(user);
      return modelMapper.map(user, UserDto.class);
    } catch (DataIntegrityViolationException e) {
      throw new ExistingEntityException(registerUserDto.getEmail());
    }
  }

  public UserDto updateUser(String username, UpdateUserDto userDto) {
    User user = loadUserByUsername(username);
    user.updateProfile(userDto.getUsername(), userDto.getEmail());
    if (userDto.getAuthorities() != null) {
      user.replaceAuthorities(userDto.getAuthorities());
    }
    if (userDto.getNewPassword() != null) {
      user.changePassword(userDto.getOldPassword(), userDto.getNewPassword(), passwordEncoder);
    }

    User savedUser = userRepository.save(user);
    logger.info("Updated user: {}", user);
    return modelMapper.map(savedUser, UserDto.class);
  }

  @Override
  public User loadUserByUsername(String username) throws UsernameNotFoundException {
    User user =
        userRepository
            .findByUsername(username)
            .orElseThrow(() -> new UsernameNotFoundException("Not found"));

    logger.info("Found user: {}", user);
    return user;
  }
}
